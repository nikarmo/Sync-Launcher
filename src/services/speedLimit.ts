export interface SpeedLimitInfo {
  limitKmh: number;
  roadName: string;
  isEstimated: boolean;
}

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const DRIVABLE_HIGHWAYS = new Set([
  'motorway',
  'motorway_link',
  'trunk',
  'trunk_link',
  'primary',
  'primary_link',
  'secondary',
  'secondary_link',
  'tertiary',
  'tertiary_link',
  'unclassified',
  'residential',
  'living_street',
  'service',
]);

const HIGHWAY_PRIORITY: Record<string, number> = {
  motorway: 10,
  trunk: 9,
  primary: 8,
  secondary: 7,
  tertiary: 6,
  unclassified: 5,
  residential: 4,
  motorway_link: 4,
  trunk_link: 4,
  primary_link: 4,
  secondary_link: 3,
  tertiary_link: 3,
  living_street: 2,
  service: 1,
};

interface OverpassWay {
  id: number;
  tags?: Record<string, string>;
  center?: { lat: number; lon: number };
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

function approxDistSq(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = lat1 - lat2;
  const dLon = (lon1 - lon2) * Math.cos((lat1 * Math.PI) / 180);
  return dLat * dLat + dLon * dLon;
}

export function formatSpeedLimitValue(limitKmh: number, units: 'metric' | 'imperial'): number {
  if (units === 'metric') return Math.round(limitKmh);
  const mph = limitKmh / 1.60934;
  return Math.max(5, Math.round(mph / 5) * 5);
}

export function isOverSpeedLimit(
  speedMph: number,
  limitKmh: number | null | undefined
): boolean {
  if (!limitKmh || limitKmh <= 0) return false;
  const speedKmh = speedMph * 1.60934;
  // 5 km/h tolerance to avoid flashing on minor GPS jitter
  return speedKmh > limitKmh + 5;
}

/** Resolves to null when no road is nearby; rejects when the lookup itself failed. */
export async function fetchRoadSpeedLimit(
  lat: number,
  lng: number,
  signal?: AbortSignal
): Promise<SpeedLimitInfo | null> {
  const query = `[out:json][timeout:6];way(around:45,${lat.toFixed(5)},${lng.toFixed(5)})["highway"];out tags center 12;`;

  let data: OverpassResponse | null = null;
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
      data = (await res.json()) as OverpassResponse;
      if (data?.elements) break;
    } catch (err) {
      if (signal?.aborted) throw err;
      // Try next Overpass mirror
    }
  }
  if (!data?.elements) throw new Error('Overpass unavailable');

  const ways = data.elements.filter(
    (el) => el.tags?.highway && DRIVABLE_HIGHWAYS.has(el.tags.highway)
  );
  if (ways.length === 0) return null;

  // Score candidate ways: prefer explicit maxspeed, closer center, and higher road class
  let best: { info: SpeedLimitInfo; score: number } | null = null;

  for (const way of ways) {
    const tags = way.tags ?? {};
    const explicit = parseOsmMaxSpeed(tags.maxspeed, tags);
    const limitKmh = explicit ?? estimateSpeedFromHighway(tags);
    if (!limitKmh) continue;

    const roadName = tags.name || tags.ref || '';
    const distScore = way.center
      ? Math.sqrt(approxDistSq(lat, lng, way.center.lat, way.center.lon)) * 111000
      : 45;
    const priority = HIGHWAY_PRIORITY[tags.highway] ?? 1;
    // Lower score is better
    const score = distScore - (explicit ? 40 : 0) - priority * 3;

    if (!best || score < best.score) {
      best = {
        score,
        info: {
          limitKmh,
          roadName,
          isEstimated: explicit === null,
        },
      };
    }
  }

  return best ? best.info : null;
}
