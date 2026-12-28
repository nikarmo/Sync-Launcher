/** Outline of a gear wheel for an SVG path. */
export function buildGearPath(
  cx: number,
  cy: number,
  teeth: number,
  rRoot: number,
  rTip: number,
  startAngleDeg = 0
): string {
  const step = (Math.PI * 2) / teeth;
  const startRad = (startAngleDeg * Math.PI) / 180;
  const pt = (r: number, angle: number) =>
    `${(cx + r * Math.cos(angle)).toFixed(2)} ${(cy + r * Math.sin(angle)).toFixed(2)}`;

  let d = '';
  let firstP1 = '';
  for (let i = 0; i < teeth; i++) {
    const base = startRad + i * step;
    const p1 = pt(rRoot, base - step * 0.24);
    const p2 = pt(rTip, base - step * 0.13);
    const p3 = pt(rTip, base + step * 0.13);
    const p4 = pt(rRoot, base + step * 0.24);
    if (i === 0) {
      firstP1 = p1;
      d += `M ${p1}`;
    } else {
      d += ` A ${rRoot} ${rRoot} 0 0 1 ${p1}`;
    }
    d += ` L ${p2} L ${p3} L ${p4}`;
  }
  d += ` A ${rRoot} ${rRoot} 0 0 1 ${firstP1} Z`;
  return d;
}
