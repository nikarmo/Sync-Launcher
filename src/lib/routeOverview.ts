/** The whole route is shown once per destination, not each time a screen with a map opens. */
let shownFor: string | null = null;

/** True only for the first call with this destination. */
export function takeRouteOverview(destKey: string): boolean {
  if (shownFor === destKey) return false;
  shownFor = destKey;
  return true;
}

/** Navigation ended, so the same place chosen again gets its overview. */
export function forgetRouteOverview(): void {
  shownFor = null;
}
