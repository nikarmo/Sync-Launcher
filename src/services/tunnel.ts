import { LatLng, bearingDeg, haversineMeters } from '../lib/geo';
import { CarPosition, Road, angleBetween } from './speedLimit';

/** Darkening for a short underpass would only flicker. */
const MIN_TUNNEL_M = 100;
/** On a parallel street above the tunnel the match may jump there for a moment. */
const FIXES_TO_LEAVE = 3;
const MAX_ENTRANCE_M = 400;
/** Without a fix for this long the GPS signal is gone. */
const GPS_SILENCE_MS = 2500;

export interface TunnelState {
  inside: boolean;
  roadId: number | null;
  /** Good fixes in a row on a road that does not belong to the tunnel */
  outsideFixes: number;
}

export const OUTSIDE: TunnelState = { inside: false, roadId: null, outsideFixes: 0 };

const isTunnel = ({ tags }: Road) =>
  Boolean(tags.tunnel) && tags.tunnel !== 'no' && tags.tunnel !== 'building_passage';

const isSame = (a: LatLng, b: LatLng) => a.lat === b.lat && a.lng === b.lng;
const ends = ({ points }: Road) => [points[0], points[points.length - 1]];
const touches = (a: Road, b: Road) =>
  a.points.some((p) => ends(b).some((end) => isSame(p, end))) ||
  b.points.some((p) => ends(a).some((end) => isSame(p, end)));

const lengthM = ({ points }: Road) =>
  points.slice(1).reduce((sum, p, i) => sum + haversineMeters(points[i].lat, points[i].lng, p.lat, p.lng), 0);

/** Tunnels long enough to matter. One tunnel is often drawn as several roads in a row. */
export function findTunnels(roads: Road[]): Road[] {
  let left = roads.filter(isTunnel);
  const found: Road[] = [];
  while (left.length > 0) {
    const chain = [left[0]];
    left = left.slice(1);
    for (let i = 0; i < chain.length; i++) {
      const next = left.filter((road) => touches(road, chain[i]));
      chain.push(...next);
      left = left.filter((road) => !next.includes(road));
    }
    if (chain.reduce((sum, road) => sum + lengthM(road), 0) >= MIN_TUNNEL_M) found.push(...chain);
  }
  return found;
}

/**
 * @param roadId the road the car is on after a good GPS fix; null when it is on none
 * @param gpsReturned the first good fix after a silence, which usually means the end of the tunnel
 */
export function nextTunnelState(
  state: TunnelState,
  roads: Road[],
  tunnels: Road[],
  roadId: number | null,
  gpsReturned = false
): TunnelState {
  const inTunnel = tunnels.some((road) => road.id === roadId);
  if (state.inside && gpsReturned && !inTunnel) return { ...OUTSIDE, roadId };
  if (roadId === null) return state;
  const isJoined = (id: number | null) => {
    const road = roads.find((r) => r.id === id);
    return Boolean(road) && tunnels.some((tunnel) => touches(tunnel, road as Road));
  };
  if (state.inside) {
    if (inTunnel) return { inside: true, roadId, outsideFixes: 0 };
    const outsideFixes = state.outsideFixes + 1;
    const left = isJoined(roadId) || outsideFixes >= FIXES_TO_LEAVE;
    return { inside: !left, roadId, outsideFixes: left ? 0 : outsideFixes };
  }
  // Only by the road that leads into it: a street above the tunnel is just as near
  const enters = inTunnel && state.roadId !== roadId && isJoined(state.roadId);
  return { inside: enters, roadId, outsideFixes: 0 };
}

/** Metres to the nearest tunnel entrance the car is heading for, or null. */
export function entranceAheadM(tunnels: Road[], car: CarPosition): number | null {
  const { headingDeg } = car;
  if (headingDeg === null) return null;
  let nearest: number | null = null;
  for (const tunnel of tunnels) {
    const { points } = tunnel;
    const ways = [
      { entrance: points[0], inside: points[1], forbidden: tunnel.tags.oneway === '-1' },
      {
        entrance: points[points.length - 1],
        inside: points[points.length - 2],
        forbidden: tunnel.tags.oneway === 'yes',
      },
    ];
    for (const { entrance, inside, forbidden } of ways) {
      if (forbidden || angleBetween(bearingDeg(entrance, inside), headingDeg) > 45) continue;
      // Where two parts of one tunnel meet there is no entrance
      if (tunnels.some((t) => t !== tunnel && ends(t).some((end) => isSame(end, entrance)))) continue;
      const distance = haversineMeters(car.lat, car.lng, entrance.lat, entrance.lng);
      const isAhead = distance < 15 || angleBetween(bearingDeg(car, entrance), headingDeg) <= 40;
      if (isAhead && distance <= MAX_ENTRANCE_M && (nearest === null || distance < nearest)) {
        nearest = distance;
      }
    }
  }
  return nearest;
}

export interface TunnelWatch {
  /** Call for every good GPS fix, also when the car stands */
  onSignal: () => void;
  /** Call after `onSignal` with the place of the car */
  onPlace: (place: {
    roads: Road[];
    tunnels: Road[];
    car: CarPosition;
    roadId: number | null;
    speedMs: number;
  }) => void;
  stop: () => void;
}

/** Follows the car through tunnels, also when GPS goes silent at the entrance. */
export function createTunnelWatch(onChange: (inside: boolean) => void): TunnelWatch {
  let state = OUTSIDE;
  let timer = 0;
  let lastSignalAt = -Infinity;
  let gpsReturned = false;

  const setState = (next: TunnelState) => {
    if (next.inside !== state.inside) onChange(next.inside);
    state = next;
  };

  return {
    onSignal() {
      const now = performance.now();
      gpsReturned ||= now - lastSignalAt > GPS_SILENCE_MS * 2;
      lastSignalAt = now;
    },
    onPlace({ roads, tunnels, car, roadId, speedMs }) {
      window.clearTimeout(timer);
      setState(nextTunnelState(state, roads, tunnels, roadId, gpsReturned));
      gpsReturned = false;
      const entranceM = state.inside ? null : entranceAheadM(tunnels, car);
      if (entranceM === null || speedMs <= 0) return;
      timer = window.setTimeout(() => {
        if (performance.now() - lastSignalAt < GPS_SILENCE_MS - 100) return;
        setState({ ...state, inside: true });
      }, Math.max(GPS_SILENCE_MS, (entranceM / speedMs) * 1000));
    },
    stop: () => window.clearTimeout(timer),
  };
}
