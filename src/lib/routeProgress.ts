import { haversineMeters, LatLng } from './geo';
import type { Turn } from './routeTurns';

export interface TrackedRoute {
  /** [lat, lng] pairs, at least two */
  points: [number, number][];
  /** Metres from each point to the end of the polyline */
  remainingAt: number[];
  distanceMeters: number;
  durationMillis: number;
  /** Straight-line placeholder used when the routing server did not answer */
  isEstimate: boolean;
  /** Empty when the routing server gave none */
  turns: Turn[];
}

export const OFF_ROUTE_METERS = 80;
export const OFF_ROUTE_FIXES = 3;
export const REROUTE_MIN_INTERVAL_MS = 15000;

export function createTrackedRoute(
  points: [number, number][],
  distanceMeters: number,
  durationMillis: number,
  isEstimate = false,
  turns: Turn[] = []
): TrackedRoute {
  const remainingAt = new Array<number>(points.length).fill(0);
  for (let i = points.length - 2; i >= 0; i--) {
    remainingAt[i] =
      remainingAt[i + 1] +
      haversineMeters(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
  }
  return { points, remainingAt, distanceMeters, durationMillis, isEstimate, turns };
}

/** Where the route passes the same place twice, the part near the last known spot wins. */
const SAME_PART_M = 200;
const SAME_ROAD_M = 20;

/**
 * Closest point of the route to the car: how far off it we are, and how much is left.
 * `lastRemainingM` is the previous answer's `distanceMeters`, if there is one.
 */
export function measureRouteProgress(
  route: TrackedRoute,
  pos: LatLng,
  lastRemainingM?: number
): { offRouteMeters: number; distanceMeters: number; durationMillis: number } {
  const mPerLat = 111320;
  const mPerLng = 111320 * Math.cos((pos.lat * Math.PI) / 180);
  let best = Infinity;
  let remaining = 0;
  let nearBest = Infinity;
  let nearRemaining = 0;
  const total = route.remainingAt[0];
  const scale = total > 0 ? route.distanceMeters / total : 0;

  for (let i = 0; i < route.points.length - 1; i++) {
    const ax = (route.points[i][1] - pos.lng) * mPerLng;
    const ay = (route.points[i][0] - pos.lat) * mPerLat;
    const bx = (route.points[i + 1][1] - pos.lng) * mPerLng;
    const by = (route.points[i + 1][0] - pos.lat) * mPerLat;
    const dx = bx - ax;
    const dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    const f = lenSq === 0 ? 0 : Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq));
    const dist = Math.hypot(ax + f * dx, ay + f * dy);
    const here =
      route.remainingAt[i + 1] + (1 - f) * (route.remainingAt[i] - route.remainingAt[i + 1]);
    if (dist < best) {
      best = dist;
      remaining = here;
    }
    if (
      lastRemainingM !== undefined &&
      dist < nearBest &&
      Math.abs(here * scale - lastRemainingM) <= SAME_PART_M
    ) {
      nearBest = dist;
      nearRemaining = here;
    }
  }
  if (nearBest <= best + SAME_ROAD_M) remaining = nearRemaining;

  const share = total > 0 ? remaining / total : 0;
  return {
    offRouteMeters: best,
    distanceMeters: route.distanceMeters * share,
    durationMillis: route.durationMillis * share,
  };
}

/** `offRouteFixes` counts consecutive GPS fixes away from the route, so one bad fix is ignored. */
export function shouldReroute(
  route: TrackedRoute,
  offRouteFixes: number,
  msSinceLastRequest: number
): boolean {
  if (msSinceLastRequest < REROUTE_MIN_INTERVAL_MS) return false;
  return route.isEstimate || offRouteFixes >= OFF_ROUTE_FIXES;
}
