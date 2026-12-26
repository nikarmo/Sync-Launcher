import { LatLng } from '../lib/geo';

export interface SpeedLimitInfo {
  limitKmh: number;
  roadName: string;
  isEstimated: boolean;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const ROAD_FILTER =
  '^((motorway|trunk|primary|secondary|tertiary)(_link)?|unclassified|residential|living_street|service)$';

/** Radius of one download; the car is matched to these roads until it nears the edge. */
export const ROADS_RADIUS_M = 300;
/** Farther than this from every road the car is on a car park or an unmapped road. */
const MAX_ROAD_DISTANCE_M = 40;

export interface Road {
  id: number;
  tags: Record<string, string>;
  points: LatLng[];
}

interface OverpassWay {
  id: number;
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number } | null>;
}

interface OverpassResponse {
  elements?: OverpassWay[];
}

function parseOsmMaxSpeed(raw: string | undefined, tags: Record<string, string>): number | null {
  if (!raw) return null;
  const val = raw.trim().toLowerCase();
  if (!val || val === 'none' || val === 'signals' || val === 'variable') return null;

  // Explicit mph (e.g., "30 mph")
  const mphMatch = val.match(/^(\d+(?:\.\d+)?)\s*mph$/);
  if (mphMatch) {
    return Math.round(Number(mphMatch[1]) * 1.60934);
  }

  // Plain numeric km/h (e.g., "50", "70", "90", "120", "140", "50 km/h")
  const kmhMatch = val.match(/^(\d+(?:\.\d+)?)(?:\s*km\/h)?$/);
  if (kmhMatch) {
    const num = Math.round(Number(kmhMatch[1]));
    if (num >= 5 && num <= 200) return num;
  }

  // Zone tags (e.g., "PL:zone30", "zone:30", "DE:zone:30")
  const zoneMatch = val.match(/zone:?(\d{2})/);
  if (zoneMatch) {
    return Number(zoneMatch[1]);
  }

  // Polish & European national implicit speed codes
  if (val.includes('living_street')) return 20;
  if (val.includes('urban')) return 50;
  if (val.includes('motorway')) return val.startsWith('pl:') ? 140 : 130;
  if (val.includes('trunk')) {
    const dual =
      tags.oneway === 'yes' ||
      Number(tags.lanes ?? '0') >= 2 ||
      tags.expressway === 'yes';
    return val.startsWith('pl:') ? (dual ? 120 : 100) : 100;
  }
  if (val.includes('rural')) {
    return val.startsWith('de:') ? 100 : 90;
  }

  return null;
}

function estimateSpeedFromHighway(tags: Record<string, string>): number | null {
  const hw = tags.highway;
  if (!hw) return null;
  switch (hw) {
    case 'motorway':
      return 140;
    case 'motorway_link':
      return 60;
    case 'trunk':
      return tags.oneway === 'yes' || Number(tags.lanes ?? '0') >= 2 ? 120 : 100;
    case 'trunk_link':
      return 60;
    case 'living_street':
      return 20;
    case 'residential':
      return 50;
    case 'service':
      return 20;
    case 'primary':
    case 'secondary':
    case 'tertiary':
    case 'unclassified':
    case 'primary_link':
    case 'secondary_link':
    case 'tertiary_link':
      // Named streets inside towns/cities default to 50 km/h in Poland/EU
      return tags.name ? 50 : 90;
    default:
      return null;
  }
}

export function formatSpeedLimitValue(limitKmh: number, units: 'metric' | 'imperial'): number {
  if (units === 'metric') return Math.round(limitKmh);
  const mph = limitKmh / 1.60934;
  return Math.max(5, Math.round(mph / 5) * 5);
}

export function isOverSpeedLimit(
  speedMph: number,
  limitKmh: number | null | undefined,
  toleranceKmh = 5
): boolean {
  if (!limitKmh || limitKmh <= 0) return false;
  // Rounded like the speed on screen, so the warning never contradicts the number
  return Math.round(speedMph * 1.60934) > limitKmh + toleranceKmh;
}

export interface OverspeedAlertState {
  armed: boolean;
  lastAlertMs: number;
}

const OVERSPEED_REARM_KMH = 3;
const OVERSPEED_ALERT_GAP_MS = 15000;

/** One sound per exceedance: it is armed again only after clearly slowing down. */
export function nextOverspeedAlert(
  state: OverspeedAlertState,
  speedMph: number,
  limitKmh: number | null | undefined,
  toleranceKmh: number,
  nowMs: number
): { state: OverspeedAlertState; alert: boolean } {
  if (!isOverSpeedLimit(speedMph, limitKmh, toleranceKmh)) {
    const slowedDown = !isOverSpeedLimit(speedMph, limitKmh, toleranceKmh - OVERSPEED_REARM_KMH);
    return { state: slowedDown ? { ...state, armed: true } : state, alert: false };
  }
  if (!state.armed || nowMs - state.lastAlertMs < OVERSPEED_ALERT_GAP_MS) {
    return { state, alert: false };
  }
  return { state: { armed: false, lastAlertMs: nowMs }, alert: true };
}

/** Roads around a position. Rejects when the lookup itself failed. */
export async function fetchRoadsNearby(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<Road[]> {
  const query = `[out:json][timeout:8];way(around:${ROADS_RADIUS_M},${lat.toFixed(5)},${lng.toFixed(5)})["highway"~"${ROAD_FILTER}"];out tags geom;`;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal,
      });
      if (!res.ok) continue;
      const data = (await res.json()) as OverpassResponse;
      if (!data?.elements) continue;
      return data.elements.flatMap((el) => {
        const points = (el.geometry ?? []).flatMap((p) => (p ? [{ lat: p.lat, lng: p.lon }] : []));
        return el.tags?.highway && points.length >= 2 ? [{ id: el.id, tags: el.tags, points }] : [];
      });
    } catch (err) {
      if (signal?.aborted) throw err;
      // Try next Overpass mirror
    }
  }
  throw new Error('Overpass unavailable');
}

export interface CarPosition extends LatLng {
  /** Direction of travel; null when standing or unknown. */
  headingDeg: number | null;
}

/** Smallest angle between two directions, 0..180. */
export function angleBetween(a: number, b: number): number {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

interface SegmentMatch {
  distanceM: number;
  /** Direction in which the road is drawn, 0 = north. */
  bearingDeg: number;
}

/** Distance from the car to every piece of the road, on a local flat grid in metres. */
function matchSegments(points: LatLng[], car: LatLng): SegmentMatch[] {
  const mPerLat = 111320;
  const mPerLng = mPerLat * Math.cos((car.lat * Math.PI) / 180);
  const matches: SegmentMatch[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const ax = (points[i].lng - car.lng) * mPerLng;
    const ay = (points[i].lat - car.lat) * mPerLat;
    const dx = (points[i + 1].lng - points[i].lng) * mPerLng;
    const dy = (points[i + 1].lat - points[i].lat) * mPerLat;
    const lengthSq = dx * dx + dy * dy;
    if (lengthSq === 0) continue;
    const along = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lengthSq));
    matches.push({
      distanceM: Math.hypot(ax + along * dx, ay + along * dy),
      bearingDeg: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360,
    });
  }
  return matches;
}

/** Extra metres for a road that does not run the way the car is going. */
function directionPenalty(bearingDeg: number, headingDeg: number | null, oneway?: string): number {
  if (headingDeg === null) return 0;
  const diff = angleBetween(bearingDeg, headingDeg);
  if (oneway === 'yes' && diff > 120) return 60;
  if (oneway === '-1' && diff < 60) return 60;
  const offAxis = Math.min(diff, 180 - diff);
  if (offAxis <= 25) return 0;
  return offAxis >= 60 ? 60 : offAxis - 25;
}

/**
 * Finds the road the car is on: the nearest one that runs in the direction of travel.
 * The road matched last time gets a small bonus, so GPS drift does not make the sign flicker.
 */
export function matchRoad(
  roads: Road[],
  car: CarPosition,
  previousRoadId: number | null
): { roadId: number; info: SpeedLimitInfo } | null {
  let best: { road: Road; score: number; sameDirection: boolean } | null = null;

  for (const road of roads) {
    const roadBias =
      (road.id === previousRoadId ? -8 : 0) + (road.tags.highway === 'service' ? 8 : 0);
    for (const segment of matchSegments(road.points, car)) {
      if (segment.distanceM > MAX_ROAD_DISTANCE_M) continue;
      const score =
        segment.distanceM +
        directionPenalty(segment.bearingDeg, car.headingDeg, road.tags.oneway) +
        roadBias;
      if (!best || score < best.score) {
        best = {
          road,
          score,
          sameDirection:
            car.headingDeg === null || angleBetween(segment.bearingDeg, car.headingDeg) <= 90,
        };
      }
    }
  }
  if (!best) return null;

  const { road, sameDirection } = best;
  const { tags } = road;
  const directional = tags[sameDirection ? 'maxspeed:forward' : 'maxspeed:backward'];
  const explicit = parseOsmMaxSpeed(directional ?? tags.maxspeed, tags);
  const limitKmh = explicit ?? estimateSpeedFromHighway(tags);
  if (!limitKmh) return null;
  return {
    roadId: road.id,
    info: { limitKmh, roadName: tags.name || tags.ref || '', isEstimated: explicit === null },
  };
}
