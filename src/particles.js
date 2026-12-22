// High-performance 2D particle, shockwave, and floating text system

export class ParticleSystem {
  constructor() {
    this.sparks = [];
    this.embers = [];
    this.rings = [];
    this.texts = [];
  }

  spawnSparks(x, y, count = 24, color = '#ff8c24', speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI + Math.random() * Math.PI * 2;
      const speed = (120 + Math.random() * 340) * speedScale;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 80,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8,
        size: 1.5 + Math.random() * 2.5,
        color,
      });
    }
  }

  spawnEmber(width, height) {
    this.embers.push({
      x: Math.random() * width,
      y: height + 10,
      vx: (Math.random() - 0.5) * 24,
      vy: -(25 + Math.random() * 55),
      life: 3 + Math.random() * 4,
      maxLife: 7,
      size: 1 + Math.random() * 2.2,
      color: Math.random() > 0.35 ? '#ff8c24' : '#00f0ff',
    });
  }

  spawnRing(x, y, color = '#00f0ff', maxRadius = 150) {
    this.rings.push({
      x,
      y,
      radius: 14,
      maxRadius,
      life: 0.42,
      maxLife: 0.42,
      color,
    });
  }

  spawnText(x, y, text, color = '#00f0ff') {
    this.texts.push({
      x,
      y,
      vy: -55,
      text,
      color,
      life: 0.85,
      maxLife: 0.85,
    });
  }

  update(dt, width, height) {
    // Ambient embers
    if (this.embers.length < 45 && Math.random() < 0.35) {
      this.spawnEmber(width, height);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 680 * dt; // gravity
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.x += e.vx * dt + Math.sin(e.life * 3) * 8 * dt;
      e.y += e.vy * dt;
      e.life -= dt;
      if (e.life <= 0 || e.y < -20) this.embers.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.radius = 14 + (r.maxRadius - 14) * (1 - Math.pow(1 - t, 3));
      if (r.life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y += t.vy * dt;
      t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Embers
    for (const e of this.embers) {
      const alpha = Math.min(1, e.life / 1.5) * 0.65;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparks
    for (const s of this.sparks) {
      const alpha = Math.max(0, s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.size;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025);
      ctx.stroke();
    }

    // Shockwave rings
    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    // Floating score / judgement text
    ctx.save();
    ctx.font = '700 20px "Orbitron", sans-serif';
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const alpha = Math.max(0, t.life / t.maxLife);
      ctx.globalAlpha = alpha;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 12;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }
}
