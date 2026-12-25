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

export function carCamera(
  car: { lat: number; lng: number; headingDeg: number },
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
