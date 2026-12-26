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

  it('makes all arrows about equally big, however they are turned and tilted', () => {
    const size = (look: 'flat' | 'sharp' | 'classic', turn: number, pitch: number) => {
      const { base, faces } = carArrow(turn, pitch, look);
      const { left, right, top, bottom } = box([base, ...faces.map((f) => f.points)].join(' '));
      return [right - left, bottom - top];
    };
    for (const pitch of [0, 58]) {
      for (const turn of [0, 90, 215]) {
        const [width, height] = size('classic', turn, pitch);
        for (const look of ['flat', 'sharp'] as const) {
          const [flatWidth, flatHeight] = size(look, turn, pitch);
          expect(Math.abs(flatWidth - width)).toBeLessThan(4);
          expect(Math.abs(flatHeight - height)).toBeLessThan(4);
        }
      }
    }
  });

  it('does not get long and thin when it points sideways on a tilted map', () => {
    const { left, right, top, bottom } = box(carArrow(90, 58, 'flat').base);
    expect((right - left) / (bottom - top)).toBeLessThan(2);
  });
});
