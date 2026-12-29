import { describe, expect, it } from 'vitest';
import { boostFor, nextSpeedVolume, SpeedVolumeState } from './speedVolume';

describe('volume that follows the speed', () => {
  const car = (steps = 30) => {
    let level = 12;
    let state: SpeedVolumeState | null = null;
    return {
      set: (v: number) => (level = v),
      at: (speedKmh: number, muted = false, mode: 'off' | 'medium' = 'medium') => {
        const answer = nextSpeedVolume(state, { level, max: 30, muted, speedKmh, mode });
        state = answer.state;
        if (answer.setTo !== null) {
          level = Math.round((Math.round((answer.setTo / 30) * steps) / steps) * 30);
          state = { ...state!, level };
        }
        return level;
      },
    };
  };

  it('rises with speed and comes back to the same level', () => {
    const c = car();
    expect([0, 55, 85, 115, 60, 0].map((v) => c.at(v))).toEqual([12, 13, 14, 15, 13, 12]);
  });
  it('comes back also where the head unit has only 15 steps', () => {
    const c = car(15);
    for (let i = 0; i < 5; i++) [0, 55, 85, 115, 85, 55].forEach((v) => c.at(v));
    expect(c.at(0)).toBe(12);
  });
  it('does not waver around a threshold', () => {
    expect(boostFor('medium', 49, 0)).toBe(0);
    expect(boostFor('medium', 49, 1)).toBe(1);
    expect(boostFor('medium', 41, 1)).toBe(0);
  });
  it("respects the driver's own changes and silence", () => {
    const c = car();
    c.at(0);
    c.at(90);
    c.set(20);
    expect(c.at(90)).toBe(20);
    expect(c.at(0)).toBe(18);
    c.set(0);
    expect(c.at(90)).toBe(0);
  });
  it('leaves everything alone while muted, and lets go when switched off', () => {
    const c = car();
    c.at(0);
    c.at(90);
    expect(c.at(0, true)).toBe(14);
    expect(c.at(90)).toBe(14);
    expect(c.at(90, false, 'off')).toBe(12);
  });
});
