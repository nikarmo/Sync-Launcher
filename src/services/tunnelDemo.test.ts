import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { matchRoad } from './speedLimit';
import { createTunnelWatch, findTunnels } from './tunnel';
import { DEMO_ROADS, DEMO_SPEED_MS, demoFixAt } from './tunnelDemo';

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const tunnels = findTunnels(DEMO_ROADS);

/** Drives the demo and tells in which seconds the screen changed. */
function drive(isSilent: (second: number) => boolean = () => false) {
  const changes: Array<[number, boolean]> = [];
  let second = 0;
  let roadId: number | null = null;
  const watch = createTunnelWatch((inside) => changes.push([second, inside]));
  for (; ; second++) {
    const fix = demoFixAt(second);
    if (fix === 'over') return { changes, seconds: second };
    if (fix !== 'silent' && !isSilent(second)) {
      roadId = matchRoad(DEMO_ROADS, fix, roadId)?.roadId ?? null;
      watch.onSignal();
      watch.onPlace({ roads: DEMO_ROADS, tunnels, car: fix, roadId, speedMs: DEMO_SPEED_MS });
    }
    vi.advanceTimersByTime(1000);
  }
}

it('turns dark in the tunnel and light when GPS comes back', () => {
  const { changes, seconds } = drive();
  expect(changes.map(([, inside]) => inside)).toEqual([true, false]);
  const [[darkAt], [lightAt]] = changes;
  expect(demoFixAt(lightAt - 1)).toBe('silent');
  expect(demoFixAt(darkAt)).not.toBe('silent');
  expect(seconds).toBeLessThan(60);
});

it('turns dark no later when GPS is lost before the entrance', () => {
  const [[darkAt]] = drive().changes;
  const [[guessedAt], ...rest] = drive((s) => s > darkAt - 6 && s < darkAt + 20).changes;
  // With GPS the road is recognised a moment after the entrance
  expect(guessedAt).toBeLessThanOrEqual(darkAt);
  expect(guessedAt).toBeGreaterThanOrEqual(darkAt - 2);
  expect(rest).toHaveLength(1);
});
