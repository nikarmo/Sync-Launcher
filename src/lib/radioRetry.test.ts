import { expect, it } from 'vitest';
import { radioRetryDelayMs } from './radioRetry';

it('backs off up to 30 s', () => {
  expect([0, 1, 2, 3, 4, 50].map((n) => radioRetryDelayMs(n, true, 0))).toEqual([
    3000, 5000, 10000, 15000, 30000, 30000,
  ]);
});

it('gives a working station longer than one that never played', () => {
  expect(radioRetryDelayMs(9, false, 119000)).toBe(30000);
  expect(radioRetryDelayMs(9, false, 121000)).toBeNull();
  expect(radioRetryDelayMs(9, true, 121000)).toBe(30000);
  expect(radioRetryDelayMs(9, true, 601000)).toBeNull();
});
