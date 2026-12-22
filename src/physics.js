// Frame-independent physics, sprite collision detection, and aperture boundary helpers

export function circleIntersects(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const rSum = r1 + r2;
  return dx * dx + dy * dy <= rSum * rSum;
}

export function pointInRing(px, py, cx, cy, innerR, outerR) {
  const dist = Math.hypot(px - cx, py - cy);
  return dist >= innerR && dist <= outerR;
}

export function resolveDraftCollision(draft, apertureRadius) {
  return circleIntersects(draft.x, draft.yOffset, draft.radius, 0, 0, apertureRadius);
}

export function stepGearPhysics(gears, ringMomentum, dt) {
  const clampedDt = Math.min(0.05, dt);
  const nextMomentum = ringMomentum * Math.pow(0.18, clampedDt);

  for (const g of gears) {
    const targetVel = 0.35 * Math.sign(g.ratio) + nextMomentum * g.ratio;
    g.vel += (targetVel - g.vel) * Math.min(1, clampedDt * 8);
    g.angle = (g.angle + g.vel * clampedDt) % (Math.PI * 2);
  }

  return nextMomentum;
}
