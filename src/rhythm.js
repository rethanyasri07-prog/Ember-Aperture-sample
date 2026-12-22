// Synchronized Rhythm Engine with beat detection, timing windows, and animated signals

export class RhythmEngine {
  constructor(bpm = 105) {
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
    this.elapsed = 0;
    this.beatIndex = 0;
    this.beatPhase = 0; // 0..1 within current beat
    this.beatPulse = 0; // 1..0 decay on each beat
    this.lastShutterBeat = -1;
  }

  setBPM(bpm) {
    this.bpm = bpm;
    this.beatInterval = 60 / bpm;
  }

  update(dt) {
    this.elapsed += dt;
    const totalBeats = this.elapsed / this.beatInterval;
    const currentBeat = Math.floor(totalBeats);
    this.beatPhase = totalBeats - currentBeat;

    if (currentBeat > this.beatIndex) {
      this.beatIndex = currentBeat;
      this.beatPulse = 1.0;
    } else {
      this.beatPulse = Math.max(0, this.beatPulse - dt * 3.8);
    }
  }

  // Returns distance in seconds to nearest beat and timing grade
  evaluateTiming() {
    const distToBeat = Math.min(this.beatPhase, 1 - this.beatPhase) * this.beatInterval;
    if (distToBeat <= 0.095) return { grade: 'PERFECT', mult: 1.4, dist: distToBeat };
    if (distToBeat <= 0.185) return { grade: 'GOOD', mult: 1.15, dist: distToBeat };
    return { grade: 'OFF-BEAT', mult: 1.0, dist: distToBeat };
  }

  // Triggered when player moves/locks shutter blades accurately on-beat
  checkShutterSync() {
    if (this.lastShutterBeat === this.beatIndex) return false;
    const timing = this.evaluateTiming();
    if (timing.grade !== 'OFF-BEAT') {
      this.lastShutterBeat = this.beatIndex;
      return timing;
    }
    return false;
  }

  draw(ctx, cx, cy) {
    ctx.save();

    // 1. Radial beat-pulse ring around the aperture
    if (this.beatPulse > 0.01) {
      ctx.strokeStyle = `rgba(0, 240, 255, ${this.beatPulse * 0.45})`;
      ctx.lineWidth = 2 + this.beatPulse * 3;
      ctx.beginPath();
      ctx.arc(cx, cy - 28, 152 + (1 - this.beatPulse) * 18, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Synchronized Beat-Rail & Converging Animated Signals
    const railY = cy - 195;
    const railW = 280;

    // Rail track
    ctx.fillStyle = 'rgba(10, 15, 28, 0.72)';
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - railW * 0.5, railY - 12, railW, 24, 12);
    ctx.fill();
    ctx.stroke();

    // Central timing window reticle
    const winW = 34;
    ctx.fillStyle = `rgba(0, 240, 255, ${0.15 + this.beatPulse * 0.35})`;
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - winW * 0.5, railY - 14, winW, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Converging left & right beat signals
    const offset = (1 - this.beatPhase) * (railW * 0.46);
    const sigColor = this.beatPhase > 0.85 || this.beatPhase < 0.15 ? '#00f0ff' : '#ff8c24';
    ctx.shadowColor = sigColor;
    ctx.shadowBlur = 12;
    ctx.fillStyle = sigColor;

    // Left signal
    ctx.beginPath();
    ctx.arc(cx - offset, railY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Right signal
    ctx.beginPath();
    ctx.arc(cx + offset, railY, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}
