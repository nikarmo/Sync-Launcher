import { describe, expect, it } from 'vitest';
import { cloudDimmingDeg, isSunDown, sunAltitudeDeg, sunBrightness } from './sun';

const warsaw = { lat: 52.23, lng: 21.01 };
const highest = (year: number, month: number, day: number) =>
  Math.max(
    ...Array.from({ length: 1440 }, (_, min) => sunAltitudeDeg(warsaw, Date.UTC(year, month, day, 0, min)))
  );

describe('height of the sun', () => {
  it('matches the solstices in Warsaw', () => {
    expect(highest(2026, 5, 21)).toBeCloseTo(61.2, 0);
    expect(highest(2026, 11, 21)).toBeCloseTo(14.3, 0);
  });
  it('sets at 21:01 on the longest day and at 15:25 on the shortest', () => {
    expect(isSunDown(sunAltitudeDeg(warsaw, Date.UTC(2026, 5, 21, 18, 57)))).toBe(false);
    expect(isSunDown(sunAltitudeDeg(warsaw, Date.UTC(2026, 5, 21, 19, 5)))).toBe(true);
    expect(isSunDown(sunAltitudeDeg(warsaw, Date.UTC(2026, 11, 21, 14, 21)))).toBe(false);
    expect(isSunDown(sunAltitudeDeg(warsaw, Date.UTC(2026, 11, 21, 14, 29)))).toBe(true);
  });
});

describe('clouds', () => {
  const fromMs = Date.UTC(2026, 11, 28, 14);
  const at = (percent: number[], min: number) =>
    cloudDimmingDeg({ fromMs, percent }, fromMs + min * 60000);
  it('dims under a closed layer, hardly under broken clouds', () => {
    expect(at([100, 100], 30)).toBe(3);
    expect(at([50, 50], 30)).toBeLessThan(0.5);
    expect(at([0, 0], 30)).toBe(0);
  });
  it('goes evenly from hour to hour', () => {
    expect(at([0, 100, 100], 59)).toBeCloseTo(at([0, 100, 100], 60), 0);
  });
  it('counts as clear without a forecast for this time', () => {
    expect(cloudDimmingDeg(undefined, fromMs)).toBe(0);
    expect(at([100, 100], -10)).toBe(0);
    expect(at([100, 100], 90)).toBe(0);
  });
  it('never brightens the screen at dusk, even when the sky clears fast', () => {
    const levels = Array.from({ length: 120 }, (_, min) => {
      const time = fromMs + min * 60000;
      const height = sunAltitudeDeg(warsaw, time) - cloudDimmingDeg({ fromMs, percent: [100, 0, 100] }, time);
      return sunBrightness(height, 0, 100);
    });
    levels.slice(1).forEach((level, i) => expect(level).toBeLessThanOrEqual(levels[i]));
  });
});

describe('brightness by the sun', () => {
  it('keeps the chosen levels by day and by night', () => {
    expect(sunBrightness(14, 10, 90)).toBe(90);
    expect(sunBrightness(-20, 10, 90)).toBe(10);
  });
  it('changes little by little in between', () => {
    expect(sunBrightness(-0.5, 0, 100)).toBe(50);
    const start = Date.UTC(2026, 11, 28, 13);
    const levels = Array.from({ length: 240 }, (_, min) =>
      sunBrightness(sunAltitudeDeg(warsaw, start + min * 60000), 0, 100)
    );
    expect(levels[0]).toBe(100);
    expect(levels[239]).toBe(0);
    levels.slice(1).forEach((level, i) => {
      expect(levels[i] - level).toBeGreaterThanOrEqual(0);
      expect(levels[i] - level).toBeLessThanOrEqual(2);
    });
  });
});
