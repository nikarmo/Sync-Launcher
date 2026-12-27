import { haversineMeters } from './geo';

export type MapViewMode = '2d-heading' | '2d-north' | '3d';

export interface MapCamera {
  lng: number;
  lat: number;
  bearing: number;
  pitch: number;
  zoom: number;
  /** Share of the map height kept free above the car, which moves the car down */
  lookAhead: number;
}

/** MapLibre counts zoom from tiles twice as large; the tilted view also needs to be closer. */
const ZOOM_OFFSET: Record<MapViewMode, number> = { '2d-heading': -1, '2d-north': -1, '3d': 1.5 };

export const toCameraZoom = (mapZoom: number, view: MapViewMode) => mapZoom + ZOOM_OFFSET[view];
export const toMapZoom = (cameraZoom: number, view: MapViewMode) =>
  Math.round(cameraZoom - ZOOM_OFFSET[view]);

/** The zoom the launcher starts with, at which the car has its full size */
const FULL_SIZE_MAP_ZOOM = 14;
const SMALLEST_CAR = 0.5;

/**
 * Seen from farther away the car gets smaller, but much slower than the streets.
 * @param zoom how close the map is where the car stands
 */
export function carSize(zoom: number, view: MapViewMode): number {
  const stepsAway = toCameraZoom(FULL_SIZE_MAP_ZOOM, view) - zoom;
  if (!Number.isFinite(stepsAway)) return SMALLEST_CAR;
  return Math.max(SMALLEST_CAR, Math.min(1, 2 ** (-0.22 * stepsAway)));
}

export interface CarPlace {
  lat: number;
  lng: number;
  headingDeg: number;
}

/** GPS of a standing car wanders by a few metres, and its heading by a degree or two. */
const DRIFT_M = 12;
const HEADING_NOISE_DEG = 2;

/** Leaves the car where it is as long as the change is only GPS noise. */
export function steadyCar(shown: CarPlace, measured: CarPlace, isMoving: boolean): CarPlace {
  const movedM = haversineMeters(shown.lat, shown.lng, measured.lat, measured.lng);
  if (!isMoving && movedM < DRIFT_M) return shown;
  const turn = mixAngle(shown.headingDeg, measured.headingDeg, 1) - mixAngle(0, shown.headingDeg, 1);
  const turnedBy = Math.min(Math.abs(turn), 360 - Math.abs(turn));
  if (turnedBy >= HEADING_NOISE_DEG) return measured;
  return movedM === 0 ? shown : { ...measured, headingDeg: shown.headingDeg };
}

export function carCamera(
  car: CarPlace,
  view: MapViewMode,
  mapZoom: number
): MapCamera {
  return {
    lng: car.lng,
    lat: car.lat,
    bearing: view === '2d-north' ? 0 : car.headingDeg,
    pitch: view === '3d' ? 58 : 0,
    zoom: toCameraZoom(mapZoom, view),
    lookAhead: view === '2d-north' ? 0 : 0.28,
  };
}

/** The short way round: from 350° to 10° it passes north, not south. */
export function mixAngle(from: number, to: number, share: number): number {
  const diff = ((((to - from) % 360) + 540) % 360) - 180;
  return (((from + diff * share) % 360) + 360) % 360;
}

export function mixCamera(from: MapCamera, to: MapCamera, share: number): MapCamera {
  const mix = (a: number, b: number) => a + (b - a) * share;
  return {
    lng: mix(from.lng, to.lng),
    lat: mix(from.lat, to.lat),
    bearing: mixAngle(from.bearing, to.bearing, share),
    pitch: mix(from.pitch, to.pitch),
    zoom: mix(from.zoom, to.zoom),
    lookAhead: mix(from.lookAhead, to.lookAhead),
  };
}
