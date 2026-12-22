import { ForgeAudio } from './audio.js';
import { ParticleSystem } from './particles.js';
import { WorkshopRenderer } from './workshop.js';
import { RhythmEngine } from './rhythm.js';
import { resolveDraftCollision } from './physics.js';

const BLUEPRINTS = [
  { name: 'PLASMA BLADE', shape: 'blade', strikesNeeded: 4, baseSpeed: 0.72 },
  { name: 'FLUX CORE', shape: 'core', strikesNeeded: 5, baseSpeed: 0.85 },
  { name: 'AEGIS PLATE', shape: 'plate', strikesNeeded: 5, baseSpeed: 0.95 },
  { name: 'ION KATANA', shape: 'blade', strikesNeeded: 6, baseSpeed: 1.08 },
];

class EmberApertureGame {
  constructor() {
    this.canvas = document.getElementById('forge-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.audio = new ForgeAudio();
    this.particles = new ParticleSystem();
    this.workshop = new WorkshopRenderer();
    this.rhythm = new RhythmEngine(105);

    // DOM references
    this.els = {
      level: document.getElementById('hud-level'),
      score: document.getElementById('hud-score'),
      combo: document.getElementById('hud-combo'),
      focus: document.getElementById('hud-focus'),
      blueprint: document.getElementById('hud-blueprint'),
      progressFill: document.getElementById('hud-progress-fill'),
      lightFill: document.getElementById('hud-light-fill'),
      rhythmFill: document.getElementById('hud-rhythm-fill'),
      integrity: document.getElementById('hud-integrity'),
      heatFill: document.getElementById('hud-heat-fill'),
      heatState: document.getElementById('hud-heat-state'),
      audioIcon: document.getElementById('audio-icon'),
      overlayStart: document.getElementById('overlay-start'),
      overlayPause: document.getElementById('overlay-pause'),
      overlayGameover: document.getElementById('overlay-gameover'),
      overlayVictory: document.getElementById('overlay-victory'),
      finalScore: document.getElementById('final-score'),
      finalForged: document.getElementById('final-forged'),
      finalCombo: document.getElementById('final-combo'),
      victoryScore: document.getElementById('victory-score'),
      victoryCombo: document.getElementById('victory-combo'),
    };

    this.mode = 'start'; // 'start' | 'playing' | 'paused' | 'gameover'
    this.lastTime = 0;
    this.hitStop = 0;
    this.shake = 0;

    this.resetState();
    this.bindEvents();
    this.resize();
    requestAnimationFrame((t) => this.loop(t));
  }

  resetState() {
    this.state = {
      score: 0,
      combo: 1,
      maxCombo: 1,
      perfectStreak: 0,
      forgedCount: 0,
      integrity: 3,
      heat: 55, // 0..100, optimal 40..75
      stoking: false,
      quenchFlash: 0,
      hammerAnim: 0,
      anvilRecoil: 0,
      levelCompleteAnim: 0,
      drafts: [],
      relic: null,
      apertureRadius: 180,
      targetRadius: 68,
      ringSpeed: 0.75,
      illumination: 1.0,
      illuminationRate: 0.28,
      iris: {
        angle: 0,
        opening: 0.5, // 0..1 -> innerR 26..110
        locked: false,
      },
    };
    this.keys = {};
    this.rhythm.elapsed = 0;
    this.rhythm.beatIndex = 0;
    this.rhythm.lastShutterBeat = -1;
    this.spawnNextRelic();
    this.syncHUD();
  }

  spawnNextRelic() {
    const isLevel1 = this.state.forgedCount === 0;
    const bp = BLUEPRINTS[this.state.forgedCount % BLUEPRINTS.length];
    const tier = Math.floor(this.state.forgedCount / BLUEPRINTS.length);
    const tierBoost = tier * 0.12;
    const targets = isLevel1
      ? [68, 68]
      : this.state.forgedCount >= 2
        ? [46, 92, 58, 102]
        : [52, 72, 92];
    this.state.relic = {
      name: isLevel1 ? 'TUTORIAL: DUAL NODE' : bp.name,
      shape: bp.shape,
      strikes: 0,
      strikesNeeded: targets.length,
      targets,
    };
    this.state.targetRadius = this.state.relic.targets[0];
    this.state.ringSpeed = isLevel1 ? 0.45 : bp.baseSpeed + tierBoost;
    this.state.illuminationRate = isLevel1 ? 0.14 : Math.min(0.48, 0.26 + tier * 0.04);
    this.rhythm.setBPM(isLevel1 ? 82 : Math.min(145, 105 + this.state.forgedCount * 6));
    this.state.drafts = isLevel1 ? [] : [
      { x: -180, yOffset: -20, vx: 65 + tier * 12, radius: 58 },
      { x: 220, yOffset: 10, vx: -(55 + tier * 10), radius: 52 },
    ];
    this.resetApertureRing();
  }

  resetApertureRing() {
    this.state.apertureRadius = 185;
    this.state.illumination = 1.0;
  }

  bindEvents() {
    window.addEventListener('resize', () => this.resize());

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.repeat && e.code === 'Space') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (this.mode === 'playing') this.strike();
      } else if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.state.stoking = true;
      } else if (e.code === 'KeyQ' || e.code === 'ArrowDown') {
        if (this.mode === 'playing') this.quench();
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        this.togglePause();
      } else if (e.code === 'KeyR') {
        this.startGame();
      } else if (e.code === 'KeyM') {
        this.toggleAudio();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.state.stoking = false;
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.mode === 'playing' && e.button === 0) this.strike();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.mode !== 'playing') return;
      if (e.buttons & 2) {
        const cx = this.width * 0.5;
        const cy = this.height * 0.52 - 28;
        const dx = e.clientX - cx;
        const dy = e.clientY - cy;
        this.state.iris.angle = Math.atan2(dy, dx);
        const dist = Math.hypot(dx, dy);
        this.state.iris.opening = Math.max(0, Math.min(1, (dist - 26) / 84));
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      if (this.mode !== 'playing') return;
      e.preventDefault();
      if (e.shiftKey) {
        this.state.iris.angle += Math.sign(e.deltaY) * 0.14;
      } else {
        this.state.iris.opening = Math.max(0, Math.min(1, this.state.iris.opening - Math.sign(e.deltaY) * 0.05));
      }
    }, { passive: false });

    document.getElementById('btn-start').addEventListener('click', () => this.startGame());
    document.getElementById('btn-resume').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-restart').addEventListener('click', () => this.startGame());
    document.getElementById('btn-restart-pause').addEventListener('click', () => this.startGame());
    document.getElementById('btn-restart-victory').addEventListener('click', () => this.startGame());
    document.getElementById('btn-continue-endless').addEventListener('click', () => {
      this.mode = 'playing';
      this.els.overlayVictory.classList.remove('active');
      this.lastTime = performance.now();
    });
    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-audio').addEventListener('click', () => this.toggleAudio());

    // Bottom HUD buttons
    const btnStoke = document.getElementById('btn-stoke');
    btnStoke.addEventListener('pointerdown', () => (this.state.stoking = true));
    btnStoke.addEventListener('pointerup', () => (this.state.stoking = false));
    btnStoke.addEventListener('pointerleave', () => (this.state.stoking = false));

    document.getElementById('btn-strike').addEventListener('click', () => {
      if (this.mode === 'playing') this.strike();
    });
    document.getElementById('btn-quench').addEventListener('click', () => {
      if (this.mode === 'playing') this.quench();
    });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  startGame() {
    this.audio.init();
    this.resetState();
    this.mode = 'playing';
    this.els.overlayStart.classList.remove('active');
    this.els.overlayPause.classList.remove('active');
    this.els.overlayGameover.classList.remove('active');
    this.els.overlayVictory.classList.remove('active');
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.mode = 'paused';
      this.els.overlayPause.classList.add('active');
    } else if (this.mode === 'paused') {
      this.mode = 'playing';
      this.els.overlayPause.classList.remove('active');
      this.lastTime = performance.now();
    }
  }

  toggleAudio() {
    this.audio.init();
    const muted = this.audio.toggleMute();
    this.els.audioIcon.textContent = muted ? '🔇' : '🔊';
  }

  quench() {
    this.state.heat = Math.max(10, this.state.heat - 24);
    this.state.quenchFlash = 0.35;
    this.workshop.applyMomentum(-3.5);
    this.audio.playQuench();
    const cx = this.width * 0.5;
    const cy = this.height * 0.52 - 20;
    this.particles.spawnSparks(cx, cy, 16, '#00f0ff', 0.7);
    this.particles.spawnText(cx, cy - 60, 'CRYO QUENCH', '#00f0ff');
    this.syncHUD();
  }

  strike() {
    const s = this.state;
    s.hammerAnim = 1;
    s.anvilRecoil = 10;
    this.workshop.applyMomentum(4.0);

    const cx = this.width * 0.5;
    const cy = this.height * 0.52 - 28;
    const diff = Math.abs(s.apertureRadius - s.targetRadius);
    const inOptimalHeat = s.heat >= 40 && s.heat <= 75;
    const heatMult = inOptimalHeat ? 1.5 : 1.0;
    const focusMult = s.iris.locked ? 1.25 : 1.0;
    const illumMult = 0.7 + s.illumination * 0.6;
    const rhythmTiming = this.rhythm.evaluateTiming();

    const tolerance = Math.max(8, 14 - Math.floor(s.forgedCount / 2));
    if (diff <= tolerance && s.illumination > 0.15) {
      // PRECISION SILHOUETTE CAPTURE
      const pinpointMult = diff <= 6 ? 1.35 : 1.0;
      const pts = Math.round(150 * s.combo * heatMult * focusMult * illumMult * rhythmTiming.mult * pinpointMult);
      s.score += pts;
      s.combo = Math.min(12, s.combo + 1);
      s.maxCombo = Math.max(s.maxCombo, s.combo);
      s.perfectStreak += 1;
      s.relic.strikes += 1;
      s.heat = Math.min(100, s.heat + 8);
      this.hitStop = 0.045;
      this.shake = 10;
      this.audio.playStrike('perfect');
      this.particles.spawnSparks(cx, cy, 38, '#ff8c24', 1.25);
      this.particles.spawnRing(cx, cy, '#00f0ff', 170);
      const label = diff <= 6 ? `PINPOINT +${pts}` : s.iris.locked ? `SHARP CAPTURE +${pts}` : `PERFECT +${pts}`;
      this.particles.spawnText(cx, cy - 55, label, '#00f0ff');

      // Chain reaction & special energy rewards on combo streaks
      if (s.perfectStreak >= 3) {
        s.score += 250;
        s.drafts.forEach((d) => (d.x = d.x >= 0 ? 320 : -320));
        this.particles.spawnRing(cx, cy, '#ff2a85', 220);
        this.particles.spawnText(cx, cy - 115, `CHAIN SURGE x${s.perfectStreak} +250`, '#ff2a85');
      }
      if (s.perfectStreak > 0 && s.perfectStreak % 5 === 0 && s.integrity < 3) {
        s.integrity += 1;
        this.particles.spawnText(cx, cy - 140, 'ENERGY REWARD: +1 INTEGRITY', '#00f0ff');
      }
    } else if (diff <= 30) {
      // GOOD
      const pts = Math.round(80 * s.combo * heatMult);
      s.score += pts;
      s.relic.strikes += 1;
      s.heat = Math.min(100, s.heat + 6);
      this.shake = 5;
      this.audio.playStrike('good');
      this.particles.spawnSparks(cx, cy, 20, '#ff8c24', 0.9);
      this.particles.spawnRing(cx, cy, '#ff8c24', 120);
      this.particles.spawnText(cx, cy - 55, `GOOD +${pts}`, '#ff8c24');
    } else {
      // MISS
      this.handleMiss(cx, cy, 'MISALIGNED');
    }

    if (s.relic.strikes >= s.relic.strikesNeeded) {
      s.forgedCount += 1;
      s.score += 300 * s.combo;
      s.levelCompleteAnim = 1.1;
      this.audio.playComplete();
      this.particles.spawnRing(cx, cy, '#00f0ff', 260);
      this.particles.spawnRing(cx, cy, '#a855f7', 190);
      this.particles.spawnSparks(cx, cy, 45, '#00f0ff', 1.4);
      this.particles.spawnText(cx, cy - 90, `${s.relic.name} COMPLETE!`, '#00f0ff');
      this.spawnNextRelic();
      if (s.forgedCount === 3) {
        this.mode = 'victory';
        this.els.victoryScore.textContent = s.score.toLocaleString();
        this.els.victoryCombo.textContent = `x${s.maxCombo}`;
        this.els.overlayVictory.classList.add('active');
      }
    } else {
      s.targetRadius = s.relic.targets[s.relic.strikes % s.relic.targets.length];
      if (s.forgedCount >= 2) {
        // Changing beat intervals on higher levels
        this.rhythm.setBPM(Math.min(155, 110 + s.forgedCount * 5 + (s.relic.strikes % 2) * 10));
      }
      this.resetApertureRing();
    }

    this.syncHUD();
  }

  handleMiss(cx, cy, reason) {
    const s = this.state;
    s.combo = 1;
    s.perfectStreak = 0;
    s.integrity -= 1;
    this.shake = 12;
    this.audio.playMiss();
    this.particles.spawnSparks(cx, cy, 14, '#ff2a85', 0.7);
    this.particles.spawnText(cx, cy - 55, reason, '#ff2a85');

    if (s.integrity <= 0) {
      this.triggerGameOver();
    }
  }

  triggerGameOver() {
    this.mode = 'gameover';
    this.els.finalScore.textContent = this.state.score.toLocaleString();
    this.els.finalForged.textContent = this.state.forgedCount;
    this.els.finalCombo.textContent = `x${this.state.maxCombo}`;
    this.els.overlayGameover.classList.add('active');
  }

  update(dt) {
    if (this.mode !== 'playing') {
      this.workshop.update(dt * 0.5);
      this.particles.update(dt, this.width, this.height);
      return;
    }

    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return;
    }

    const s = this.state;
    this.workshop.update(dt);
    this.particles.update(dt, this.width, this.height);
    const prevBeat = this.rhythm.beatIndex;
    this.rhythm.update(dt);
    if (this.rhythm.beatIndex > prevBeat) {
      this.audio.playBeatTick();
    }

    // Iris-focus shutter blade controls (keyboard)
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) {
      s.iris.angle -= 2.4 * dt;
      this.workshop.applyMomentum(-10 * dt);
    }
    if (this.keys['KeyD'] || this.keys['ArrowRight']) {
      s.iris.angle += 2.4 * dt;
      this.workshop.applyMomentum(10 * dt);
    }
    if (this.keys['KeyE'] || this.keys['PageUp']) {
      s.iris.opening = Math.min(1, s.iris.opening + 0.75 * dt);
    }
    if (this.keys['KeyC'] || this.keys['PageDown']) {
      s.iris.opening = Math.max(0, s.iris.opening - 0.75 * dt);
    }

    const irisRadius = 26 + s.iris.opening * 84;
    const wasLocked = s.iris.locked;
    s.iris.locked = Math.abs(irisRadius - s.targetRadius) <= 12;
    if (!wasLocked && s.iris.locked) {
      const sync = this.rhythm.checkShutterSync();
      if (sync) {
        const bonus = sync.grade === 'PERFECT' ? 75 : 40;
        s.score += bonus * s.combo;
        const cx = this.width * 0.5;
        const cy = this.height * 0.52 - 28;
        this.particles.spawnRing(cx, cy, '#00f0ff', 135);
        this.particles.spawnText(cx, cy - 85, `SHUTTER SYNC +${bonus * s.combo}`, '#00f0ff');
      }
    }

    // Decay animations
    if (s.hammerAnim > 0) s.hammerAnim = Math.max(0, s.hammerAnim - dt * 4.5);
    if (s.anvilRecoil > 0) s.anvilRecoil = Math.max(0, s.anvilRecoil - dt * 45);
    if (s.quenchFlash > 0) s.quenchFlash = Math.max(0, s.quenchFlash - dt);
    if (s.levelCompleteAnim > 0) s.levelCompleteAnim = Math.max(0, s.levelCompleteAnim - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 38);

    // Thermal simulation
    if (s.stoking) {
      s.heat = Math.min(100, s.heat + 34 * dt);
    } else {
      s.heat = Math.max(10, s.heat - 7.5 * dt);
    }

    // Overheat check (disabled in Level 1 tutorial — no charcoal hazards)
    if (s.forgedCount === 0) {
      s.heat = Math.min(72, s.heat);
    } else if (s.heat >= 99.5) {
      s.heat = 72;
      this.handleMiss(this.width * 0.5, this.height * 0.52 - 30, 'OVERHEAT!');
    }

    // Contracting aperture ring & fading silhouette illumination
    s.apertureRadius -= 130 * s.ringSpeed * dt;
    s.illumination = Math.max(0, s.illumination - s.illuminationRate * dt);

    // Moving dying-charcoal drafts (Level 2+, unpredictable surges on Level 3+)
    for (const d of s.drafts) {
      if (s.forgedCount >= 2 && Math.random() < 0.015) {
        d.vx = -d.vx * (0.85 + Math.random() * 0.35);
      }
      d.x += d.vx * dt;
      if (d.x > 360) d.x = -360;
      if (d.x < -360) d.x = 360;

      // Disturb aperture timing & obscure silhouette when overlapping center
      if (resolveDraftCollision(d, 32)) {
        s.illumination = Math.max(0, s.illumination - 0.18 * dt);
        s.apertureRadius += Math.sin(this.rhythm.elapsed * 18) * 28 * dt;
        s.iris.angle += Math.sign(d.vx) * 0.45 * dt;
      }
    }
    if (s.apertureRadius < 18 || s.illumination <= 0) {
      const reason = s.illumination <= 0 ? 'LIGHT FADED' : 'TOO LATE';
      this.handleMiss(this.width * 0.5, this.height * 0.52 - 30, reason);
      this.resetApertureRing();
    }

    this.syncHUD();
  }

  syncHUD() {
    const s = this.state;
    this.els.level.textContent = s.forgedCount + 1;
    this.els.score.textContent = String(s.score).padStart(6, '0');
    this.els.combo.textContent = `x${s.combo}`;

    const irisRadius = 26 + s.iris.opening * 84;
    const focusAcc = Math.max(0, Math.round(100 - (Math.abs(irisRadius - s.targetRadius) / 60) * 100));
    this.els.focus.textContent = s.iris.locked ? 'LOCKED' : `${focusAcc}%`;
    this.els.focus.className = s.iris.locked ? 'hud-value neon-cyan' : 'hud-value';

    if (this.els.lightFill) {
      this.els.lightFill.style.width = `${Math.round(s.illumination * 100)}%`;
    }
    if (this.els.rhythmFill) {
      this.els.rhythmFill.style.width = `${Math.round((1 - this.rhythm.beatPhase) * 100)}%`;
    }

    if (s.relic) {
      this.els.blueprint.textContent = s.relic.name;
      const pct = (s.relic.strikes / s.relic.strikesNeeded) * 100;
      this.els.progressFill.style.width = `${pct}%`;
    }

    const pips = this.els.integrity.querySelectorAll('.pip');
    pips.forEach((pip, idx) => {
      pip.classList.toggle('active', idx < s.integrity);
    });

    this.els.heatFill.style.width = `${s.heat}%`;
    if (s.heat > 75) {
      this.els.heatState.textContent = 'OVERHEAT RISK';
      this.els.heatState.className = 'heat-badge danger';
    } else if (s.heat >= 40) {
      this.els.heatState.textContent = 'OPTIMAL ZONE';
      this.els.heatState.className = 'heat-badge optimal';
    } else {
      this.els.heatState.textContent = 'LOW HEAT';
      this.els.heatState.className = 'heat-badge cold';
    }
  }

  drawApertureRing(ctx) {
    if (this.mode !== 'playing') return;
    const cx = this.width * 0.5;
    const cy = this.height * 0.52 - 28;
    const s = this.state;
    const diff = Math.abs(s.apertureRadius - s.targetRadius);
    const aligned = diff <= 14;

    ctx.save();
    ctx.translate(cx, cy);

    // Target sweet-spot ring
    ctx.strokeStyle = aligned ? '#00f0ff' : 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = aligned ? 4 : 2;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = aligned ? 20 : 8;
    ctx.beginPath();
    ctx.arc(0, 0, s.targetRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Contracting neon ring
    ctx.strokeStyle = aligned ? '#00f0ff' : '#ff8c24';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = aligned ? '#00f0ff' : '#ff8c24';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, s.apertureRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  drawApertureNodes(ctx) {
    const cx = this.width * 0.5;
    const ny = this.height * 0.52 + 148;
    const strikes = this.state.relic ? this.state.relic.strikes : 0;
    const nodes = [-84, 0, 84];

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 42, 133, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + nodes[0], ny);
    ctx.lineTo(cx + nodes[2], ny);
    ctx.stroke();

    nodes.forEach((ox, idx) => {
      const done = idx < strikes;
      ctx.fillStyle = done ? '#ff2a85' : '#0f172a';
      ctx.strokeStyle = '#00f0ff';
      ctx.shadowColor = done ? '#ff2a85' : '#00f0ff';
      ctx.shadowBlur = done ? 16 : 6;
      ctx.beginPath();
      ctx.arc(cx + ox, ny, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.restore();
  }

  drawCharcoalDrafts(ctx) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.52 - 28;
    for (const d of this.state.drafts) {
      ctx.save();
      const gx = cx + d.x;
      const gy = cy + d.yOffset;
      const grad = ctx.createRadialGradient(gx, gy, 8, gx, gy, d.radius);
      grad.addColorStop(0, 'rgba(12, 10, 18, 0.85)');
      grad.addColorStop(0.65, 'rgba(40, 22, 35, 0.55)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, d.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawLevel1Tutorial(ctx) {
    const cx = this.width * 0.5;
    const cy = this.height * 0.52;
    const strikes = this.state.relic ? this.state.relic.strikes : 0;

    ctx.save();
    // Two connected aperture nodes below the anvil
    const n1x = cx - 64;
    const n2x = cx + 64;
    const ny = cy + 148;

    ctx.strokeStyle = 'rgba(0, 240, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(n1x, ny);
    ctx.lineTo(n2x, ny);
    ctx.stroke();

    [n1x, n2x].forEach((nx, idx) => {
      const done = idx < strikes;
      ctx.fillStyle = done ? '#00f0ff' : '#0f172a';
      ctx.strokeStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = done ? 16 : 6;
      ctx.beginPath();
      ctx.arc(nx, ny, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Clear silhouette capture instructions
    ctx.shadowBlur = 0;
    ctx.font = '600 14px "Rajdhani", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8f1ff';
    ctx.fillText(
      'LEVEL 1 TUTORIAL: Align iris (E/C or Wheel) & press SPACE on the beat to capture both silhouettes!',
      cx,
      ny + 30
    );
    ctx.restore();
  }

  loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - this.lastTime) / 1000 || 0.016);
    this.lastTime = timestamp;

    this.update(dt);

    this.ctx.save();
    if (this.shake > 0) {
      const dx = (Math.random() - 0.5) * this.shake;
      const dy = (Math.random() - 0.5) * this.shake;
      this.ctx.translate(dx, dy);
    }

    this.workshop.draw(this.ctx, this.width, this.height, this.state);
    this.drawApertureRing(this.ctx);
    if (this.mode === 'playing') {
      this.rhythm.draw(this.ctx, this.width * 0.5, this.height * 0.52);
      this.drawCharcoalDrafts(this.ctx);
      if (this.state.forgedCount === 0) {
        this.drawLevel1Tutorial(this.ctx);
      } else {
        this.drawApertureNodes(this.ctx);
      }
      if (this.state.levelCompleteAnim > 0) {
        const a = Math.min(1, this.state.levelCompleteAnim);
        this.ctx.save();
        this.ctx.globalAlpha = a;
        this.ctx.font = '900 32px "Orbitron", sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.shadowColor = '#00f0ff';
        this.ctx.shadowBlur = 24;
        this.ctx.fillStyle = '#00f0ff';
        this.ctx.fillText('LEVEL COMPLETE', this.width * 0.5, this.height * 0.52 - 140);
        this.ctx.restore();
      }
    }
    this.particles.draw(this.ctx);
    this.ctx.restore();

    requestAnimationFrame((t) => this.loop(t));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new EmberApertureGame();
});
