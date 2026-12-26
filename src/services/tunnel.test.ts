import { describe, expect, it } from 'vitest';
import { Road } from './speedLimit';
import { entranceAheadM, findTunnels, nextTunnelState, OUTSIDE, TunnelState } from './tunnel';

/** Offset in metres: x = east, y = north. */
const at = (x: number, y: number) => ({
  lat: 52 + y / 111320,
  lng: 21 + x / (111320 * Math.cos((52 * Math.PI) / 180)),
});
const road = (id: number, tags: Record<string, string>, ...points: Array<[number, number]>): Road => ({
  id,
  tags: { highway: 'primary', ...tags },
  points: points.map(([x, y]) => at(x, y)),
});

const approach = road(1, {}, [0, -500], [0, 0]);
const first = road(2, { tunnel: 'yes' }, [0, 0], [0, 60]);
const second = road(3, { tunnel: 'yes' }, [0, 60], [0, 400]);
const exit = road(4, {}, [0, 400], [0, 900]);
const above = road(5, {}, [8, -500], [8, 900]);
const roads = [approach, first, second, exit, above];
const tunnels = findTunnels(roads);
const drive = (ids: Array<number | null>, from: TunnelState = OUTSIDE) =>
  ids.reduce((state, id) => nextTunnelState(state, roads, tunnels, id), from);

describe('findTunnels', () => {
  it('joins the parts of one tunnel and skips short underpasses', () => {
    expect(tunnels.map((r) => r.id)).toEqual([2, 3]);
    expect(findTunnels([road(1, { tunnel: 'yes' }, [0, 0], [0, 40])])).toEqual([]);
    expect(findTunnels([road(1, { tunnel: 'building_passage' }, [0, 0], [0, 400])])).toEqual([]);
  });
});

describe('nextTunnelState', () => {
  it('is dark from the entrance to the exit', () => {
    expect(drive([1]).inside).toBe(false);
    expect(drive([1, 2]).inside).toBe(true);
    expect(drive([1, 2, 3, 3]).inside).toBe(true);
    expect(drive([1, 2, 3, 4]).inside).toBe(false);
  });

  it('stays light on a street above the tunnel', () => {
    expect(drive([5, 3, 3, 5]).inside).toBe(false);
  });

  it('does not flash when the match jumps to the street above', () => {
    expect(drive([1, 2, 5, 3]).inside).toBe(true);
    expect(drive([1, 2, 5, 5, 5]).inside).toBe(false);
  });

  it('keeps its state away from known roads', () => {
    expect(drive([1, 2, null]).inside).toBe(true);
  });
});

describe('GPS coming back', () => {
  const inside = drive([1, 2]);
  const back = (id: number | null) => nextTunnelState(inside, roads, tunnels, id, true).inside;

  it('ends the darkness at once, unless the car is still in the tunnel', () => {
    expect(back(5)).toBe(false);
    expect(back(null)).toBe(false);
    expect(back(3)).toBe(true);
  });
});

describe('entranceAheadM', () => {
  const ahead = (x: number, y: number, headingDeg: number | null) =>
    entranceAheadM(tunnels, { ...at(x, y), headingDeg });

  it('measures to the entrance in front of the car', () => {
    expect(ahead(0, -100, 0)).toBeCloseTo(100, -1);
    expect(ahead(0, 500, 180)).toBeCloseTo(100, -1);
  });

  it('finds none behind, far away, to the side or for a standing car', () => {
    expect(ahead(0, -100, 180)).toBeNull();
    expect(ahead(0, 500, 0)).toBeNull();
    expect(ahead(0, -2000, 0)).toBeNull();
    expect(ahead(-100, 0, 90)).toBeNull();
    expect(ahead(0, -100, null)).toBeNull();
  });

  it('does not enter a one-way tunnel from its end', () => {
    const oneway = [road(1, { tunnel: 'yes', oneway: 'yes' }, [0, 0], [0, 400])];
    expect(entranceAheadM(oneway, { ...at(0, 500), headingDeg: 180 })).toBeNull();
  });
});
