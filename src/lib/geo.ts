export interface LatLng {
  lat: number;
  lng: number;
}

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const WEATHER_REFRESH_DISTANCE_M = 5000;

/** Position used for weather: only follows the car once it has moved a few kilometres. */
export function nextWeatherAnchor(prev: LatLng | null, current: LatLng): LatLng {
  if (!prev) return current;
  const moved = haversineMeters(prev.lat, prev.lng, current.lat, current.lng);
  return moved >= WEATHER_REFRESH_DISTANCE_M ? current : prev;
}

export const SPEED_LIMIT_MIN_MOVE_M = 150;
export const SPEED_LIMIT_MIN_INTERVAL_MS = 10000;

export function shouldQuerySpeedLimit(
  last: (LatLng & { ts: number; ok: boolean }) | null,
  current: LatLng,
  nowMs: number
): boolean {
  if (!last) return true;
  if (nowMs - last.ts < SPEED_LIMIT_MIN_INTERVAL_MS) return false;
  // After a failed lookup retry on time alone, even if the car barely moved
  if (!last.ok) return true;
  return haversineMeters(last.lat, last.lng, current.lat, current.lng) >= SPEED_LIMIT_MIN_MOVE_M;
}

/** Direction from one point to another, 0 = north, clockwise. */
export function bearingDeg(from: LatLng, to: LatLng): number {
  const dx = (to.lng - from.lng) * Math.cos((from.lat * Math.PI) / 180);
  const dy = to.lat - from.lat;
  return ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360;
}
