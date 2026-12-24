import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchRoadSpeedLimit, isOverSpeedLimit } from './speedLimit';

const respond = (elements: unknown[]) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ elements }))));
const way = (tags: Record<string, string>) => ({ id: 1, tags, center: { lat: 52, lon: 21 } });

afterEach(() => vi.unstubAllGlobals());

describe('fetchRoadSpeedLimit', () => {
  it('uses the signed limit', async () => {
    respond([way({ highway: 'primary', maxspeed: '70', name: 'Testowa' })]);
    expect(await fetchRoadSpeedLimit(52, 21)).toEqual({
      limitKmh: 70,
      roadName: 'Testowa',
      isEstimated: false,
    });
  });
  it.each([
    [{ highway: 'motorway', maxspeed: 'PL:motorway' }, 140, false],
    [{ highway: 'residential', maxspeed: 'PL:zone30' }, 30, false],
    [{ highway: 'living_street' }, 20, true],
    [{ highway: 'secondary' }, 90, true],
    [{ highway: 'secondary', name: 'Polna' }, 50, true],
  ])('%o -> %d km/h', async (tags, limitKmh, isEstimated) => {
    respond([way(tags as Record<string, string>)]);
    expect(await fetchRoadSpeedLimit(52, 21)).toMatchObject({ limitKmh, isEstimated });
  });
  it('ignores footpaths and tries the mirror when a server fails', async () => {
    respond([way({ highway: 'footway' })]);
    expect(await fetchRoadSpeedLimit(52, 21)).toBeNull();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 504 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ elements: [way({ highway: 'primary', maxspeed: '90' })] }))
      );
    vi.stubGlobal('fetch', fetchMock);
    expect((await fetchRoadSpeedLimit(52, 21))?.limitKmh).toBe(90);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

it('warns only above a 5 km/h tolerance', () => {
  expect(isOverSpeedLimit(54 / 1.60934, 50)).toBe(false);
  expect(isOverSpeedLimit(57 / 1.60934, 50)).toBe(true);
  expect(isOverSpeedLimit(100, undefined)).toBe(false);
});

it('rejects when every server is unreachable, so the caller can retry', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 504 })));
  await expect(fetchRoadSpeedLimit(52, 21)).rejects.toThrow();
});
