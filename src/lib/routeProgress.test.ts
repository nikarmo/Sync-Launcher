import { describe, expect, it } from 'vitest';
import { createTrackedRoute, measureRouteProgress, shouldReroute } from './routeProgress';

const route = createTrackedRoute([[52, 21], [52.01, 21], [52.02, 21]], 2400, 120000);

describe('route progress', () => {
  it('scales distance and time by what is left', () => {
    const half = measureRouteProgress(route, { lat: 52.01, lng: 21 });
    expect(half.offRouteMeters).toBeLessThan(1);
    expect(half.distanceMeters).toBeCloseTo(1200, 0);
    expect(half.durationMillis).toBeCloseTo(60000, -2);
    expect(measureRouteProgress(route, { lat: 52.02, lng: 21 }).distanceMeters).toBeCloseTo(0, 3);
  });
  it('measures sideways distance between points', () => {
    const off = measureRouteProgress(route, { lat: 52.005, lng: 21.002 });
    expect(off.offRouteMeters).toBeGreaterThan(130);
    expect(off.offRouteMeters).toBeLessThan(140);
  });
});

describe('reroute', () => {
  it('waits for repeated off-route fixes and the minimum interval', () => {
    expect(shouldReroute(route, 0, 60000)).toBe(false);
    expect(shouldReroute(route, 2, 60000)).toBe(false);
    expect(shouldReroute(route, 3, 14000)).toBe(false);
    expect(shouldReroute(route, 3, 15000)).toBe(true);
  });
  it('keeps retrying when only a straight-line estimate is shown', () => {
    expect(shouldReroute({ ...route, isEstimate: true }, 0, 15000)).toBe(true);
  });
});

describe('a road driven there and back', () => {
  const there = createTrackedRoute([[52, 21], [52.02, 21], [52, 21.00001]], 4448, 300000);
  it('stays on the part the car was on', () => {
    const early = measureRouteProgress(there, { lat: 52.005, lng: 21.00001 }, 3950);
    expect(early.distanceMeters).toBeGreaterThan(3850);
    const late = measureRouteProgress(there, { lat: 52.005, lng: 21 }, 600);
    expect(late.distanceMeters).toBeLessThan(600);
  });
});
