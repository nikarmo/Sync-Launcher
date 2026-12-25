import { describe, expect, it } from 'vitest';
import { carArrow } from './carArrow';

const box = (points: string) => {
  const all = points.split(' ').map((p) => p.split(',').map(Number));
  const xs = all.map(([x]) => x);
  const ys = all.map(([, y]) => y);
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
};

describe('carArrow', () => {
  it('shows only the roof from above, and the back walls when tilted', () => {
    expect(carArrow(0, 0).faces).toHaveLength(4);
    expect(carArrow(0, 58).faces.length).toBeGreaterThan(4);
  });

  it('lights one side more than the other', () => {
    const shades = carArrow(0, 0).faces.map((f) => f.shade);
    expect(Math.max(...shades) - Math.min(...shades)).toBeGreaterThan(0.4);
  });

  it('points where the car goes', () => {
    const up = box(carArrow(0, 0).shadow);
    expect(-up.top).toBeGreaterThan(up.bottom);
    const right = box(carArrow(90, 0).shadow);
    expect(right.right).toBeGreaterThan(-right.left);
  });
});
