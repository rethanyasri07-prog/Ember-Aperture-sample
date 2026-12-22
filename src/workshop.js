// Futuristic Cyber-Forge Workshop Renderer

export class WorkshopRenderer {
  constructor() {
    this.time = 0;
    this.gears = [
      { id: 'leftDrive', dx: -215, dy: -45, r: 44, teeth: 12, angle: 0, vel: 0.4, ratio: 1.0, color: '#ff8c24' },
      { id: 'leftIdler', dx: -158, dy: -115, r: 30, teeth: 8, angle: 0, vel: -0.6, ratio: -1.45, color: '#00f0ff' },
      { id: 'leftSub', dx: -275, dy: -105, r: 24, teeth: 7, angle: 0, vel: -0.8, ratio: -1.8, color: '#a855f7' },
      { id: 'rightIdler', dx: 158, dy: -115, r: 30, teeth: 8, angle: 0, vel: -0.6, ratio: -1.45, color: '#00f0ff' },
      { id: 'rightDrive', dx: 215, dy: -45, r: 44, teeth: 12, angle: 0, vel: 0.4, ratio: 1.0, color: '#a855f7' },
      { id: 'rightSub', dx: 275, dy: -105, r: 24, teeth: 7, angle: 0, vel: -0.8, ratio: -1.8, color: '#ff8c24' },
    ];
    this.ringMomentum = 0;
  }

  applyMomentum(impulse) {
    this.ringMomentum = Math.max(-6, Math.min(6, this.ringMomentum + impulse));
  }

  update(dt) {
    this.time += dt;
    // Decay extra momentum smoothly toward ambient idle
    this.ringMomentum *= Math.pow(0.18, dt);

    for (const g of this.gears) {
      const targetVel = 0.35 * Math.sign(g.ratio) + this.ringMomentum * g.ratio;
      g.vel += (targetVel - g.vel) * Math.min(1, dt * 8);
      g.angle += g.vel * dt;
    }
  }

  draw(ctx, width, height, state) {
    const cx = width * 0.5;
    const cy = height * 0.52;
    const heatNorm = Math.max(0, Math.min(1, state.heat / 100));

    // 1. Deep mysterious cyber-forge background gradient with violet undertones
    const bgGrad = ctx.createRadialGradient(cx, cy - 30, 40, cx, cy, Math.max(width, height) * 0.8);
    bgGrad.addColorStop(0, '#18223d');
    bgGrad.addColorStop(0.45, '#0e1326');
    bgGrad.addColorStop(0.8, '#080917');
    bgGrad.addColorStop(1, '#04050b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Metallic architecture, cyan energy pipes, and violet reflections
    this.drawArchitecture(ctx, width, height, cx, cy, heatNorm);

    // 3. Luminous perspective floor
    this.drawLuminousFloor(ctx, width, height, cx, cy, heatNorm);

    // 4. Background rotating Aperture Machinery & Interconnected Gears
    if (state.forgedCount >= 2) {
      this.drawFurnaceChamber(ctx, width, height, cx, cy, heatNorm);
    }
    if (state.forgedCount >= 1) {
      this.drawHighPressureMachinery(ctx, width, height, cx, cy, heatNorm);
    }
    this.drawGears(ctx, cx, cy - 20);
    this.drawApertureMachinery(ctx, cx, cy, heatNorm, state.combo);

    // 4b. Cinder-hearth iris-focus shutter blades
    if (state.iris) {
      this.drawIrisShutter(ctx, cx, cy - 28, state.iris, heatNorm);
    }

    // 5. Animated Futuristic Bellows & Side Conduits
    this.drawBellowsMachinery(ctx, width, height, cx, cy, heatNorm, state.stoking, state.quenchFlash);

    // 6. Mysterious volumetric mist & light shafts
    this.drawAtmosphere(ctx, width, height, cx, cy, heatNorm);

    // 7. Central Magnetic Anvil
    this.drawAnvil(ctx, cx, cy, heatNorm, state.anvilRecoil);

    // 8. Active Relic being forged on the anvil
    if (state.relic) {
      this.drawRelic(ctx, cx, cy - 28 + state.anvilRecoil * 0.5, state.relic, heatNorm, state.illumination ?? 1, state.iris?.locked);
    }

    // 9. Kinetic Hammer Arm
    this.drawHammer(ctx, cx, cy - 34, state.hammerAnim);
  }

  drawArchitecture(ctx, width, height, cx, cy, heatNorm) {
    ctx.save();

    // Metallic wall panels
    const panelW = 140;
    for (let x = 0; x < width; x += panelW) {
      ctx.fillStyle = (Math.floor(x / panelW) % 2 === 0) ? 'rgba(14, 20, 36, 0.55)' : 'rgba(10, 14, 26, 0.55)';
      ctx.fillRect(x, 0, panelW - 2, cy + 120);
      ctx.strokeStyle = 'rgba(138, 43, 226, 0.12)'; // subtle violet seam
      ctx.lineWidth = 1;
      ctx.strokeRect(x, 0, panelW - 2, cy + 120);
    }

    // Overhead metallic trusses
    ctx.fillStyle = '#0c1120';
    ctx.fillRect(0, 0, width, 54);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 54);
    ctx.lineTo(width, 54);
    ctx.stroke();

    // Diagonal structural steel beams with violet edge reflection
    ctx.strokeStyle = '#12192e';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.12);
    ctx.lineTo(cx - 270, cy + 85);
    ctx.moveTo(width, height * 0.12);
    ctx.lineTo(cx + 270, cy + 85);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(168, 85, 247, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.12 + 11);
    ctx.lineTo(cx - 270, cy + 96);
    ctx.moveTo(width, height * 0.12 + 11);
    ctx.lineTo(cx + 270, cy + 96);
    ctx.stroke();

    // Glowing cyan energy pipes running along the upper walls toward the center
    const pulse = 0.65 + 0.35 * Math.sin(this.time * 3.2);
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 14 * pulse;
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.45 + 0.35 * pulse})`;
    ctx.lineWidth = 4;

    // Left cyan pipe
    ctx.beginPath();
    ctx.moveTo(0, 92);
    ctx.lineTo(cx - 340, 92);
    ctx.lineTo(cx - 290, 150);
    ctx.lineTo(cx - 290, cy - 30);
    ctx.stroke();

    // Right cyan pipe
    ctx.beginPath();
    ctx.moveTo(width, 92);
    ctx.lineTo(cx + 340, 92);
    ctx.lineTo(cx + 290, 150);
    ctx.lineTo(cx + 290, cy - 30);
    ctx.stroke();

    // Traveling energy nodes along the pipes
    const nodeT = (this.time * 0.45) % 1;
    ctx.fillStyle = '#e0ffff';
    ctx.beginPath();
    ctx.arc((cx - 340) * nodeT, 92, 4, 0, Math.PI * 2);
    ctx.arc(width - (width - (cx + 340)) * nodeT, 92, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawLuminousFloor(ctx, width, height, cx, cy, heatNorm) {
    ctx.save();
    const floorY = cy + 115;
    const floorH = height - floorY;

    // Base luminous floor gradient with violet & cyan reflections
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
    floorGrad.addColorStop(0, `rgba(139, 92, 246, ${0.18 + heatNorm * 0.08})`);
    floorGrad.addColorStop(0.35, 'rgba(15, 23, 42, 0.92)');
    floorGrad.addColorStop(1, '#04060d');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, width, floorH);

    // Horizon glow line
    ctx.shadowColor = '#a855f7';
    ctx.shadowBlur = 16;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Perspective grid lines on the floor
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1;
    const numCols = 14;
    for (let i = -numCols; i <= numCols; i++) {
      const topX = cx + i * 55;
      const botX = cx + i * 165;
      ctx.beginPath();
      ctx.moveTo(topX, floorY);
      ctx.lineTo(botX, height);
      ctx.stroke();
    }

    // Horizontal luminous floor seams
    for (let r = 1; r <= 5; r++) {
      const t = Math.pow(r / 5, 1.6);
      const y = floorY + floorH * t;
      ctx.strokeStyle = `rgba(168, 85, 247, ${0.22 * (1 - t * 0.5)})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawFurnaceChamber(ctx, width, height, cx, cy, heatNorm) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Massive outer rotating reactor ring
    ctx.save();
    ctx.translate(cx, cy - 20);
    ctx.rotate(this.time * 0.22);
    ctx.strokeStyle = 'rgba(255, 42, 133, 0.28)';
    ctx.lineWidth = 14;
    ctx.setLineDash([70, 30]);
    ctx.beginPath();
    ctx.arc(0, 0, 305, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. Twin glowing magenta energy cores
    const pulse = 0.7 + 0.3 * Math.sin(this.time * 4.5);
    [-340, 340].forEach((ox) => {
      const coreX = cx + ox;
      const coreY = cy - 40;
      const grad = ctx.createRadialGradient(coreX, coreY, 4, coreX, coreY, 55 * pulse);
      grad.addColorStop(0, '#ff2a85');
      grad.addColorStop(0.5, 'rgba(255, 42, 133, 0.35)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(coreX, coreY, 55 * pulse, 0, Math.PI * 2);
      ctx.fill();
    });

    // 3. Holographic machinery telemetry arcs
    ctx.strokeStyle = `rgba(0, 240, 255, ${0.22 + heatNorm * 0.2})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 280, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 20, 280, Math.PI * 0.25, Math.PI * 0.75);
    ctx.stroke();

    ctx.restore();
  }

  drawHighPressureMachinery(ctx, width, height, cx, cy, heatNorm) {
    ctx.save();

    // 1. Moving overhead gantry crane silhouette
    const gantryX = cx + Math.sin(this.time * 0.45) * (width * 0.22);
    ctx.fillStyle = 'rgba(12, 16, 32, 0.85)';
    ctx.fillRect(gantryX - 70, 54, 140, 26);
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(gantryX - 70, 54, 140, 26);

    // 2. Massive flanking hydraulic press pistons
    const pistonOffset = Math.sin(this.time * 2.2) * 18;
    [-255, 255].forEach((px) => {
      ctx.fillStyle = '#0c1222';
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      ctx.fillRect(cx + px - 24, 54, 48, 85 + pistonOffset);
      ctx.strokeRect(cx + px - 24, 54, 48, 85 + pistonOffset);

      // Cyan energy channel on piston
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#00f0ff';
      ctx.fillRect(cx + px - 3, 64, 6, 65 + pistonOffset);
      ctx.shadowBlur = 0;
    });

    // 3. Large outer rotating electric-purple aperture ring
    ctx.save();
    ctx.translate(cx, cy - 20);
    ctx.rotate(-this.time * (0.35 + heatNorm * 0.3));
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.32)';
    ctx.lineWidth = 10;
    ctx.setLineDash([54, 24]);
    ctx.beginPath();
    ctx.arc(0, 0, 255, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  drawGears(ctx, cx, cy) {
    ctx.save();
    for (const g of this.gears) {
      ctx.save();
      ctx.translate(cx + g.dx, cy + g.dy);
      ctx.rotate(g.angle);

      // Gear body
      ctx.fillStyle = '#0d1426';
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 1.8;
      ctx.shadowColor = g.color;
      ctx.shadowBlur = 8;

      const outerR = g.r + 7;
      const innerR = g.r - 2;
      ctx.beginPath();
      for (let i = 0; i < g.teeth; i++) {
        const a0 = (i * Math.PI * 2) / g.teeth;
        const a1 = a0 + (Math.PI * 2) / (g.teeth * 4);
        const a2 = a0 + (Math.PI * 2) / (g.teeth * 2);
        const a3 = a0 + (Math.PI * 6) / (g.teeth * 4);
        if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner hub & spokes
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();
  }

  drawApertureMachinery(ctx, cx, cy, heatNorm, combo) {
    ctx.save();
    ctx.translate(cx, cy - 20);

    const speed = 0.25 + combo * 0.05 + heatNorm * 0.4;

    // Outer segmented ring
    ctx.save();
    ctx.rotate(this.time * speed * 0.4);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.18)';
    ctx.lineWidth = 8;
    ctx.setLineDash([42, 18]);
    ctx.beginPath();
    ctx.arc(0, 0, 210, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Counter-rotating amber gear ring
    ctx.save();
    ctx.rotate(-this.time * speed * 0.7);
    ctx.strokeStyle = `rgba(255, 140, 36, ${0.15 + heatNorm * 0.35})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 12]);
    ctx.beginPath();
    ctx.arc(0, 0, 172, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Furnace core glow behind anvil
    const coreGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 150);
    coreGrad.addColorStop(0, `rgba(255, 140, 36, ${0.22 + heatNorm * 0.35})`);
    coreGrad.addColorStop(0.5, `rgba(0, 240, 255, ${0.08 + heatNorm * 0.1})`);
    coreGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 150, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawIrisShutter(ctx, cx, cy, iris, heatNorm) {
    ctx.save();
    ctx.translate(cx, cy);

    const outerR = 148;
    const innerR = 26 + iris.opening * 84; // 26..110px
    const edgeColor = iris.locked ? '#00f0ff' : heatNorm > 0.75 ? '#ff2a85' : '#a855f7';

    // 1. Outer Mechanical Actuator Housing & Degree Ticks
    ctx.save();
    ctx.rotate(iris.angle * 0.35);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, outerR + 8, 0, Math.PI * 2);
    ctx.stroke();

    for (let t = 0; t < 36; t++) {
      const ta = (t * Math.PI * 2) / 36;
      const len = t % 3 === 0 ? 10 : 5;
      ctx.strokeStyle = t % 3 === 0 ? 'rgba(0, 240, 255, 0.45)' : 'rgba(168, 85, 247, 0.3)';
      ctx.lineWidth = t % 3 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ta) * (outerR + 2), Math.sin(ta) * (outerR + 2));
      ctx.lineTo(Math.cos(ta) * (outerR + 2 + len), Math.sin(ta) * (outerR + 2 + len));
      ctx.stroke();
    }
    ctx.restore();

    // 2. Counter-Rotating Secondary Micro-Vane Ring
    ctx.save();
    ctx.rotate(-iris.angle * 1.4 + this.time * 0.25);
    const vaneCount = 12;
    for (let v = 0; v < vaneCount; v++) {
      const va = (v * Math.PI * 2) / vaneCount;
      ctx.save();
      ctx.rotate(va);
      ctx.fillStyle = 'rgba(20, 28, 52, 0.7)';
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(innerR + 10, -6);
      ctx.lineTo(outerR - 6, -16);
      ctx.lineTo(outerR - 6, 8);
      ctx.lineTo(innerR + 14, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // 3. Primary Independently Pivoting Shutter Blades (10 blades)
    ctx.save();
    ctx.rotate(iris.angle);
    const bladeCount = 10;
    const pivotTilt = (1 - iris.opening) * 0.42; // realistic mechanical pivot as blades close

    for (let i = 0; i < bladeCount; i++) {
      const a = (i * Math.PI * 2) / bladeCount;
      const microOsc = Math.sin(this.time * 2.5 + i * 0.6) * 0.012;
      ctx.save();
      ctx.rotate(a);

      // Pivot around outer hinge pin
      ctx.translate(outerR - 10, 0);
      ctx.rotate(pivotTilt + microOsc);
      ctx.translate(-(outerR - 10), 0);

      // Beveled metallic blade body
      ctx.fillStyle = 'rgba(11, 16, 30, 0.92)';
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.5)';
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(innerR, -13);
      ctx.lineTo(outerR - 6, -38);
      ctx.lineTo(outerR - 6, 24);
      ctx.lineTo(innerR + 8, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing leading edge
      ctx.shadowColor = edgeColor;
      ctx.shadowBlur = iris.locked ? 16 : 7;
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(innerR, -13);
      ctx.lineTo(innerR + 8, 20);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Mechanical hinge pin
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(outerR - 12, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
    ctx.restore();

    // 4. Glowing Energy Rings & Precision Focus Reticle
    ctx.shadowColor = edgeColor;
    ctx.shadowBlur = iris.locked ? 20 : 8;
    ctx.strokeStyle = edgeColor;
    ctx.lineWidth = iris.locked ? 2.8 : 1.4;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, innerR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }
    ctx.save();
    const leftX = Math.max(85, cx - 330);
    const rightX = Math.min(width - 85, cx + 330);

    // Animated bellows compression (faster & deeper when stoking)
    const pumpSpeed = stoking ? 6.5 : 2.2;
    const pumpPhase = Math.sin(this.time * pumpSpeed);
    const squeeze = 0.5 + 0.5 * pumpPhase; // 0..1

    // Left Bellows & Plasma Conduit
    this.drawBellowsUnit(ctx, leftX, cy + 20, 1, squeeze, stoking ? '#ff8c24' : '#00f0ff');
    this.drawConduit(ctx, leftX - 58, cy + 40, stoking ? '#ff8c24' : '#ff5e00', 0.4 + heatNorm * 0.6);

    // Right Bellows & Cryo Condenser
    this.drawBellowsUnit(ctx, rightX, cy + 20, -1, 1 - squeeze, quenchFlash > 0 ? '#00f0ff' : '#a855f7');
    this.drawConduit(ctx, rightX + 58, cy + 40, '#00f0ff', quenchFlash > 0 ? 1 : 0.35);

    ctx.restore();
  }

  drawBellowsUnit(ctx, x, y, dir, squeeze, glowColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);

    const bellowsW = 46 + squeeze * 28;
    const pleats = 4;
    const pleatW = bellowsW / pleats;

    // Nozzle pointing toward central forge
    ctx.fillStyle = '#162038';
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bellowsW, -12);
    ctx.lineTo(bellowsW + 26, -6);
    ctx.lineTo(bellowsW + 26, 6);
    ctx.lineTo(bellowsW, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accordion pleats
    ctx.fillStyle = '#0d1426';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < pleats; i++) {
      const px = i * pleatW;
      ctx.beginPath();
      ctx.moveTo(px, -36);
      ctx.lineTo(px + pleatW * 0.5, -44);
      ctx.lineTo(px + pleatW, -36);
      ctx.lineTo(px + pleatW, 36);
      ctx.lineTo(px + pleatW * 0.5, 44);
      ctx.lineTo(px, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Glowing energy core seam on bellows
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 0);
    ctx.lineTo(bellowsW - 4, 0);
    ctx.stroke();

    ctx.restore();
  }

  drawAtmosphere(ctx, width, height, cx, cy, heatNorm) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Volumetric-style cyan & electric-violet light beams
    const beamOffsets = [-180, 0, 180];
    beamOffsets.forEach((bx, idx) => {
      const beamGrad = ctx.createLinearGradient(cx + bx * 0.5, 0, cx + bx, cy + 140);
      const col = idx === 1 ? 'rgba(0, 240, 255, 0.09)' : 'rgba(168, 85, 247, 0.07)';
      beamGrad.addColorStop(0, col);
      beamGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = beamGrad;

      ctx.beginPath();
      ctx.moveTo(cx + bx * 0.4 - 45, 0);
      ctx.lineTo(cx + bx * 0.4 + 45, 0);
      ctx.lineTo(cx + bx + 110, cy + 140);
      ctx.lineTo(cx + bx - 110, cy + 140);
      ctx.closePath();
      ctx.fill();
    });

    // 2. Dynamic plasma lighting pool around the anvil
    const plasmaR = 190 + heatNorm * 90 + Math.sin(this.time * 4) * 12;
    const plasmaGrad = ctx.createRadialGradient(cx, cy - 20, 10, cx, cy - 20, plasmaR);
    plasmaGrad.addColorStop(0, `rgba(0, 240, 255, ${0.14 + heatNorm * 0.14})`);
    plasmaGrad.addColorStop(0.5, `rgba(168, 85, 247, ${0.08 + heatNorm * 0.08})`);
    plasmaGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = plasmaGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - 20, plasmaR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Animated energy waves across the luminous floor
    const waveY = cy + 118;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= width; x += 24) {
      const y = waveY + Math.sin(x * 0.015 + this.time * 3.5) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 4. Subtle neon screen-edge glow
    const edgeGrad = ctx.createRadialGradient(cx, cy, Math.min(width, height) * 0.35, cx, cy, Math.max(width, height) * 0.75);
    edgeGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    edgeGrad.addColorStop(1, `rgba(0, 240, 255, ${0.05 + heatNorm * 0.05})`);
    ctx.fillStyle = edgeGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
  }

  drawConduit(ctx, x, y, color, intensity) {
    ctx.save();
    ctx.fillStyle = '#0f1626';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 22, y - 95, 44, 150, 8);
    ctx.fill();
    ctx.stroke();

    // Glowing plasma tube inside
    ctx.shadowColor = color;
    ctx.shadowBlur = 18 * intensity;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.25 + intensity * 0.7;
    const fillH = 120 * Math.min(1, intensity);
    ctx.beginPath();
    ctx.roundRect(x - 8, y + 40 - fillH, 16, fillH, 4);
    ctx.fill();
    ctx.restore();
  }

  drawAnvil(ctx, cx, cy, heatNorm, recoil) {
    ctx.save();
    ctx.translate(cx, cy + 48 + recoil);

    // Anvil pedestal
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-95, 0);
    ctx.lineTo(95, 0);
    ctx.lineTo(125, 68);
    ctx.lineTo(-125, 68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing magnetic top plate
    ctx.shadowColor = heatNorm > 0.75 ? '#ff2a85' : '#00f0ff';
    ctx.shadowBlur = 16;
    ctx.fillStyle = heatNorm > 0.75 ? '#ff2a85' : '#00f0ff';
    ctx.fillRect(-86, -6, 172, 6);

    ctx.restore();
  }

  drawRelic(ctx, x, y, relic, heatNorm, illumination = 1, locked = false) {
    ctx.save();
    ctx.translate(x, y);

    const glowColor = locked ? '#00f0ff' : heatNorm > 0.75 ? '#ff2a85' : heatNorm > 0.38 ? '#ff8c24' : '#00f0ff';
    ctx.globalAlpha = 0.25 + illumination * 0.75;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = (locked ? 26 : 16) * illumination;
    ctx.strokeStyle = glowColor;
    ctx.fillStyle = locked ? 'rgba(0, 240, 255, 0.16)' : 'rgba(10, 14, 26, 0.92)';
    ctx.lineWidth = locked ? 3 : 2;

    ctx.beginPath();
    if (relic.shape === 'blade') {
      ctx.moveTo(-75, 8);
      ctx.lineTo(45, -14);
      ctx.lineTo(82, 0);
      ctx.lineTo(45, 14);
      ctx.closePath();
    } else if (relic.shape === 'core') {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * 34;
        const py = Math.sin(a) * 34;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.roundRect(-48, -22, 96, 44, 10);
    }
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawHammer(ctx, cx, cy, hammerAnim) {
    if (hammerAnim <= 0) return;
    ctx.save();
    // Smooth strike arc
    const t = 1 - hammerAnim;
    const angle = -0.9 + Math.sin(t * Math.PI) * 1.15;
    ctx.translate(cx + 120, cy - 90);
    ctx.rotate(angle);

    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#ff8c24';
    ctx.lineWidth = 2;
    ctx.fillRect(-130, -8, 130, 14);

    // Hammer head
    ctx.shadowColor = '#ff8c24';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-155, -28, 44, 56, 6);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
