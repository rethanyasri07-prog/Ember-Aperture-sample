// Futuristic Cyber-Forge Workshop Renderer

export class WorkshopRenderer {
  constructor() {
    this.time = 0;
  }

  update(dt) {
    this.time += dt;
  }

  draw(ctx, width, height, state) {
    const cx = width * 0.5;
    const cy = height * 0.52;
    const heatNorm = Math.max(0, Math.min(1, state.heat / 100));

    // 1. Deep cyber-forge background gradient
    const bgGrad = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(width, height) * 0.75);
    bgGrad.addColorStop(0, `rgba(22, 32, 56, 1)`);
    bgGrad.addColorStop(0.55, '#0b101d');
    bgGrad.addColorStop(1, '#05070c');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Subtle architectural grid & structural trusses
    this.drawArchitecture(ctx, width, height, cx, cy, heatNorm);

    // 3. Background rotating Aperture Machinery
    this.drawApertureMachinery(ctx, cx, cy, heatNorm, state.combo);

    // 4. Side Plasma Conduits & Cryo Vents
    this.drawSideMachinery(ctx, width, height, cx, cy, heatNorm, state.stoking, state.quenchFlash);

    // 5. Central Magnetic Anvil
    this.drawAnvil(ctx, cx, cy, heatNorm, state.anvilRecoil);

    // 6. Active Relic being forged on the anvil
    if (state.relic) {
      this.drawRelic(ctx, cx, cy - 28 + state.anvilRecoil * 0.5, state.relic, heatNorm);
    }

    // 7. Kinetic Hammer Arm
    this.drawHammer(ctx, cx, cy - 34, state.hammerAnim);
  }

  drawArchitecture(ctx, width, height, cx, cy, heatNorm) {
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
    ctx.lineWidth = 1;

    const step = 64;
    for (let x = (cx % step); x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = (cy % step); y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Diagonal support beams
    ctx.strokeStyle = 'rgba(18, 28, 48, 0.9)';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.15);
    ctx.lineTo(cx - 260, cy + 40);
    ctx.moveTo(width, height * 0.15);
    ctx.lineTo(cx + 260, cy + 40);
    ctx.stroke();

    // Neon floor reflection
    const floorY = cy + 120;
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
    floorGrad.addColorStop(0, `rgba(255, 140, 36, ${0.06 + heatNorm * 0.12})`);
    floorGrad.addColorStop(1, 'rgba(5, 7, 12, 0.95)');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, width, height - floorY);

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

  drawSideMachinery(ctx, width, height, cx, cy, heatNorm, stoking, quenchFlash) {
    ctx.save();
    const leftX = Math.max(70, cx - 320);
    const rightX = Math.min(width - 70, cx + 320);

    // Left: Plasma Furnace Conduit
    this.drawConduit(ctx, leftX, cy + 40, stoking ? '#ff8c24' : '#ff5e00', 0.4 + heatNorm * 0.6);
    // Right: Cryo-Quench Condenser
    this.drawConduit(ctx, rightX, cy + 40, '#00f0ff', quenchFlash > 0 ? 1 : 0.35);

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

  drawRelic(ctx, x, y, relic, heatNorm) {
    ctx.save();
    ctx.translate(x, y);

    const glowColor = heatNorm > 0.75 ? '#ff2a85' : heatNorm > 0.38 ? '#ff8c24' : '#00f0ff';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = glowColor;
    ctx.fillStyle = 'rgba(20, 30, 50, 0.9)';
    ctx.lineWidth = 2.5;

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
