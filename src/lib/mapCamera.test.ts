import { describe, expect, it } from 'vitest';
import { carCamera, mixAngle, toCameraZoom, toMapZoom } from './mapCamera';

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
