const RETRY_DELAYS_MS = [3000, 5000, 10000, 15000, 30000];

/** Keep trying longer once the station has actually played (tunnel, dead zone). */
const GIVE_UP_AFTER_PLAYING_MS = 10 * 60 * 1000;
/** Never played: covers a head unit whose modem connects late after ignition. */
const GIVE_UP_NEVER_PLAYED_MS = 2 * 60 * 1000;

export const RADIO_STALL_TIMEOUT_MS = 20000;

/** Delay before the next reconnect, or null when it is time to report an error. */
export function radioRetryDelayMs(
  retryCount: number,
  hasPlayed: boolean,
  failingForMs: number
): number | null {
  const limit = hasPlayed ? GIVE_UP_AFTER_PLAYING_MS : GIVE_UP_NEVER_PLAYED_MS;
  if (failingForMs >= limit) return null;
  return RETRY_DELAYS_MS[Math.min(retryCount, RETRY_DELAYS_MS.length - 1)];
}
