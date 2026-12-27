import { describe, expect, it } from 'vitest';
import { carCamera, carSize, mixAngle, steadyCar, toCameraZoom, toMapZoom } from './mapCamera';

const car = { lat: 50, lng: 19, headingDeg: 90 };

describe('mixAngle', () => {
  it('turns the short way round', () => {
    expect(mixAngle(350, 10, 0.5)).toBeCloseTo(0);
    expect(mixAngle(10, 350, 0.25)).toBeCloseTo(5);
    expect(mixAngle(90, 180, 1)).toBeCloseTo(180);
  });
});

describe('carCamera', () => {
  it('turns the map with the car, except in the north view', () => {
    expect(carCamera(car, '2d-heading', 14)).toMatchObject({ bearing: 90, pitch: 0 });
    expect(carCamera(car, '2d-north', 14)).toMatchObject({ bearing: 0, pitch: 0, lookAhead: 0 });
    expect(carCamera(car, '3d', 14).pitch).toBeGreaterThan(40);
  });
});

describe('zoom', () => {
  it('survives the way to the camera and back', () => {
    for (const view of ['2d-heading', '2d-north', '3d'] as const) {
      expect(toMapZoom(toCameraZoom(15, view), view)).toBe(15);
    }
  });
});

describe('carSize', () => {
  it('gets smaller as the map moves away, down to a half', () => {
    for (const view of ['2d-heading', '3d'] as const) {
      const at = (mapZoom: number) => carSize(toCameraZoom(mapZoom, view), view);
      expect(at(14)).toBe(1);
      expect(at(17)).toBe(1);
      expect(at(12)).toBeLessThan(0.8);
      expect(at(12)).toBeGreaterThan(at(11));
      expect(at(4)).toBe(0.5);
    }
  });
});

describe('steadyCar', () => {
  const fewMetersAway = { ...car, lat: car.lat + 0.00005, headingDeg: 95 };

  it('ignores GPS drift of a standing car, but not a real move', () => {
    expect(steadyCar(car, fewMetersAway, false)).toBe(car);
    const moved = { ...car, lat: car.lat + 0.0005 };
    expect(steadyCar(car, moved, false)).toEqual(moved);
  });

  it('follows a moving car and ignores only small changes of heading', () => {
    expect(steadyCar(car, fewMetersAway, true)).toEqual(fewMetersAway);
    const nudged = { ...fewMetersAway, headingDeg: 91 };
    expect(steadyCar(car, nudged, true)).toEqual({ ...nudged, headingDeg: 90 });
    const north = { ...car, headingDeg: 359.5 };
    expect(steadyCar(north, { ...north, headingDeg: 0.5 }, true)).toBe(north);
  });
});
