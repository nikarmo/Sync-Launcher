import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchRoadsNearby, isOverSpeedLimit, matchRoad, nextOverspeedAlert, Road } from './speedLimit';

const LAT = 52;
const LNG = 21;
/** Offset in metres from the car: x = east, y = north. */
const at = (x: number, y: number) => ({
  lat: LAT + y / 111320,
  lng: LNG + x / (111320 * Math.cos((LAT * Math.PI) / 180)),
});
const road = (id: number, tags: Record<string, string>, ...points: Array<[number, number]>): Road => ({
  id,
  tags: { highway: 'primary', ...tags },
  points: points.map(([x, y]) => at(x, y)),
});
const car = (headingDeg: number | null) => ({ ...at(0, 0), headingDeg });
const limitOf = (roads: Road[], heading: number | null, previous: number | null = null) =>
  matchRoad(roads, car(heading), previous)?.info.limitKmh;

const northbound: Array<[number, number]> = [[0, -2000], [0, 2000]];

describe('matchRoad', () => {
  it('measures to the road itself, not to its middle', () => {
    // The car drives on a long road whose middle is 900 m away, next to a short side street
    const main = road(1, { maxspeed: '90' }, [3, -100], [3, 1900]);
    const side = road(2, { maxspeed: '30' }, [25, -10], [25, 10]);
    expect(limitOf([side, main], 0)).toBe(90);
    expect(limitOf([side, main], null)).toBe(90);
  });

  it('ignores a crossing street the car is just passing', () => {
    const main = road(1, { maxspeed: '70' }, [6, -500], [6, 500]);
    const crossing = road(2, { maxspeed: '30' }, [-200, 0], [200, 0]);
    expect(limitOf([crossing, main], 0)).toBe(70);
    expect(limitOf([crossing, main], 90)).toBe(30); // after turning into it
  });

  it('picks the carriageway that goes the right way', () => {
    const wrongWay = road(1, { maxspeed: '50', oneway: 'yes' }, [2, 500], [2, -500]);
    const rightWay = road(2, { maxspeed: '80', oneway: 'yes' }, [14, -500], [14, 500]);
    expect(limitOf([wrongWay, rightWay], 0)).toBe(80);
  });

  it('does not jump to a parallel service road because of GPS drift', () => {
    const main = road(1, { maxspeed: '70' }, [9, -500], [9, 500]);
    const service = road(2, { highway: 'service', maxspeed: '20' }, [-6, -500], [-6, 500]);
    expect(limitOf([service, main], 0, 1)).toBe(70);
  });

  it('reads limits that differ by direction', () => {
    const r = road(1, { 'maxspeed:forward': '50', 'maxspeed:backward': '70' }, ...northbound);
    expect(limitOf([r], 0)).toBe(50);
    expect(limitOf([r], 180)).toBe(70);
  });

  it('gives nothing away from any road', () => {
    expect(matchRoad([road(1, { maxspeed: '50' }, [60, -500], [60, 500])], car(0), null)).toBeNull();
    expect(matchRoad([], car(0), null)).toBeNull();
  });

  it.each([
    [{ highway: 'motorway', maxspeed: 'PL:motorway' }, 140, false],
    [{ highway: 'residential', maxspeed: 'PL:zone30' }, 30, false],
    [{ highway: 'living_street' }, 20, true],
    [{ highway: 'secondary' }, 90, true],
    [{ highway: 'secondary', name: 'Polna' }, 50, true],
  ])('%o -> %d km/h', (tags, limitKmh, isEstimated) => {
    const r = road(1, tags as Record<string, string>, ...northbound);
    expect(matchRoad([r], car(0), null)?.info).toMatchObject({ limitKmh, isEstimated });
  });
});

describe('fetchRoadsNearby', () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (elements: unknown[]) => new Response(JSON.stringify({ elements }));

  it('uses the mirror when a server fails', async () => {
    const geometry = [{ lat: 52, lon: 21 }, null, { lat: 52.001, lon: 21 }];
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 504 }))
      .mockResolvedValueOnce(answer([{ id: 7, tags: { highway: 'primary' }, geometry }, { id: 8 }]));
    vi.stubGlobal('fetch', fetchMock);
    expect(await fetchRoadsNearby(52, 21)).toEqual([
      {
        id: 7,
        tags: { highway: 'primary' },
        points: [{ lat: 52, lng: 21 }, { lat: 52.001, lng: 21 }],
      },
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('rejects when every server is unreachable, so the caller can retry', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 504 })));
    await expect(fetchRoadsNearby(52, 21)).rejects.toThrow();
  });
});

it('warns only above a 5 km/h tolerance', () => {
  expect(isOverSpeedLimit(54 / 1.60934, 50)).toBe(false);
  expect(isOverSpeedLimit(57 / 1.60934, 50)).toBe(true);
  expect(isOverSpeedLimit(100, undefined)).toBe(false);
});

it('the overspeed sound plays once until the car slows down', () => {
  let state = { armed: true, lastAlertMs: -Infinity };
  const drive = (kmh: number, second: number) => {
    const next = nextOverspeedAlert(state, kmh / 1.60934, 50, 10, second * 1000);
    state = next.state;
    return next.alert;
  };
  expect(drive(60, 0)).toBe(false);
  expect(drive(62, 1)).toBe(true);
  expect(drive(65, 2)).toBe(false);
  expect(drive(59, 20)).toBe(false); // hovering around the threshold is not a new exceedance
  expect(drive(62, 21)).toBe(false);
  expect(drive(50, 30)).toBe(false);
  expect(drive(62, 31)).toBe(true);
  expect(drive(50, 33)).toBe(false);
  expect(drive(62, 34)).toBe(false); // too soon after the previous sound
});
