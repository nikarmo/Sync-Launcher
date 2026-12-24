import { haversineMeters, LatLng } from './geo';

export interface TrackedRoute {
  /** [lat, lng] pairs, at least two */
  points: [number, number][];
  /** Metres from each point to the end of the polyline */
  remainingAt: number[];
  distanceMeters: number;
  durationMillis: number;
  /** Straight-line placeholder used when the routing server did not answer */
  isEstimate: boolean;
}

export const OFF_ROUTE_METERS = 80;
export const OFF_ROUTE_FIXES = 3;
export const REROUTE_MIN_INTERVAL_MS = 15000;

export function createTrackedRoute(
  points: [number, number][],
  distanceMeters: number,
  durationMillis: number,
  isEstimate = false
): TrackedRoute {
  const remainingAt = new Array<number>(points.length).fill(0);
  for (let i = points.length - 2; i >= 0; i--) {
    remainingAt[i] =
      remainingAt[i + 1] +
      haversineMeters(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1]);
  }
  return { points, remainingAt, distanceMeters, durationMillis, isEstimate };
}

/** Closest point of the route to the car: how far off it we are, and how much is left. */
export function measureRouteProgress(
  route: TrackedRoute,
  pos: LatLng
): { offRouteMeters: number; distanceMeters: number; durationMillis: number } {
  const mPerLat = 111320;
  const mPerLng = 111320 * Math.cos((pos.lat * Math.PI) / 180);
  let best = Infinity;
  let remaining = 0;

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
    if (dist < best) {
      best = dist;
      remaining =
        route.remainingAt[i + 1] + (1 - f) * (route.remainingAt[i] - route.remainingAt[i + 1]);
    }
  }

  const total = route.remainingAt[0];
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
