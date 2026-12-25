import { LiveWeatherData } from '../services/openMeteo';
import { haversineMeters, LatLng } from './geo';

const WEATHER_KEY = 'sync3_last_weather_v1';
const POSITION_KEY = 'sync3_last_position_v1';
/** Older forecasts would only mislead. */
const WEATHER_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const POSITION_MIN_MOVE_M = 300;

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full
  }
}

export function loadSavedWeather(nowMs = Date.now()): LiveWeatherData | null {
  const saved = read<LiveWeatherData>(WEATHER_KEY);
  if (!saved?.current || !Array.isArray(saved.daily) || !Array.isArray(saved.hourly)) return null;
  return nowMs - saved.updatedAt < WEATHER_MAX_AGE_MS ? saved : null;
}

export function saveWeather(data: LiveWeatherData): void {
  write(WEATHER_KEY, data);
}

let lastSaved: LatLng | null = null;

/** Where the car was last seen, so the map opens there before GPS finds a position. */
export function loadLastPosition(): LatLng | null {
  const saved = read<LatLng>(POSITION_KEY);
  return Number.isFinite(saved?.lat) && Number.isFinite(saved?.lng) ? saved : null;
}

export function saveLastPosition(position: LatLng): void {
  if (
    lastSaved &&
    haversineMeters(lastSaved.lat, lastSaved.lng, position.lat, position.lng) < POSITION_MIN_MOVE_M
  ) {
    return;
  }
  lastSaved = position;
  write(POSITION_KEY, position);
}
