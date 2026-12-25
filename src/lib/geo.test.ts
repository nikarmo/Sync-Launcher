import { describe, expect, it } from 'vitest';
import { bearingDeg, nextWeatherAnchor, shouldQuerySpeedLimit } from './geo';

const start = { lat: 52.2297, lng: 21.0122 };
const north = (m: number) => ({ lat: start.lat + m / 111195, lng: start.lng });

describe('weather anchor', () => {
  it('ignores GPS fixes until the car has moved 5 km', () => {
    expect(nextWeatherAnchor(null, start)).toBe(start);
    expect(nextWeatherAnchor(start, north(4900))).toBe(start);
    expect(nextWeatherAnchor(start, north(5100))).not.toBe(start);
  });
});

describe('speed limit lookup', () => {
  const last = { ...start, ts: 0, ok: true };
  it('needs both distance and time after a successful lookup', () => {
    expect(shouldQuerySpeedLimit(null, start, 0)).toBe(true);
    expect(shouldQuerySpeedLimit(last, north(200), 9000)).toBe(false);
    expect(shouldQuerySpeedLimit(last, north(50), 11000)).toBe(false);
    expect(shouldQuerySpeedLimit(last, north(160), 11000)).toBe(true);
  });
  it('retries a failed lookup after 10 s without waiting for distance', () => {
    expect(shouldQuerySpeedLimit({ ...last, ok: false }, start, 9000)).toBe(false);
    expect(shouldQuerySpeedLimit({ ...last, ok: false }, start, 11000)).toBe(true);
  });
});

it('computes direction of travel', () => {
  expect(bearingDeg(start, north(100))).toBeCloseTo(0);
  expect(bearingDeg(north(100), start)).toBeCloseTo(180);
  expect(bearingDeg(start, { lat: start.lat, lng: start.lng + 0.01 })).toBeCloseTo(90);
});
