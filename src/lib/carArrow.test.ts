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
    const up = box(carArrow(0, 0).base);
    expect(-up.top).toBeGreaterThan(up.bottom);
    const right = box(carArrow(90, 0).base);
    expect(right.right).toBeGreaterThan(-right.left);
  });

  it('keeps every arrow inside its place on the map, also turned and tilted', () => {
    for (const look of ['flat', 'sharp', 'classic'] as const) {
      for (let turn = 0; turn < 360; turn += 15) {
        const { base, faces } = carArrow(turn, 58, look);
        for (const { left, right, top, bottom } of [base, ...faces.map((f) => f.points)].map(box)) {
          expect(Math.max(-left, right, -top, bottom)).toBeLessThan(42);
        }
      }
    }
  });

  it('makes both flat arrows equally tall on a flat map', () => {
    const height = (look: 'flat' | 'sharp', pitch: number) => {
      const { top, bottom } = box(carArrow(0, pitch, look).base);
      return bottom - top;
    };
    expect(height('flat', 0)).toBeCloseTo(height('sharp', 0), 1);
    expect(height('flat', 58)).toBeGreaterThan(height('sharp', 58));
  });
});
