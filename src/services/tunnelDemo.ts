import { bearingDeg, haversineMeters, LatLng } from '../lib/geo';
import { CarPosition, Road } from './speedLimit';

const toPoints = (lngLat: Array<[number, number]>): LatLng[] =>
  lngLat.map(([lng, lat]) => ({ lat, lng }));

/** Tunel Katowicki, eastbound. Geometry © OpenStreetMap contributors */
const APPROACH = toPoints([
  [19.01766, 50.26566],
  [19.01864, 50.26542],
  [19.0191, 50.26532],
  [19.02071, 50.26493],
  [19.02123, 50.26482],
  [19.02252, 50.2645],
]);
const TUNNEL = toPoints([
  [19.02252, 50.2645],
  [19.02454, 50.26406],
  [19.02963, 50.26281],
  [19.03112, 50.26252],
]);
const EXIT = toPoints([
  [19.03112, 50.26252],
  [19.03224, 50.26238],
  [19.03308, 50.26232],
  [19.03512, 50.26221],
  [19.0396, 50.26197],
]);

export const DEMO_ROADS: Road[] = [
  { id: 1, tags: { highway: 'primary', oneway: 'yes' }, points: APPROACH },
  { id: 2, tags: { highway: 'primary', oneway: 'yes', tunnel: 'yes' }, points: TUNNEL },
  { id: 3, tags: { highway: 'primary', oneway: 'yes' }, points: EXIT },
];

export const DEMO_SPEED_MS = 70 / 3.6;

const lengthM = (points: LatLng[]) =>
  points.slice(1).reduce((sum, p, i) => sum + haversineMeters(points[i].lat, points[i].lng, p.lat, p.lng), 0);

const PATH = [...APPROACH, ...TUNNEL.slice(1), ...EXIT.slice(1)];
const ENTRANCE_M = lengthM(APPROACH);
const EXIT_M = ENTRANCE_M + lengthM(TUNNEL);
/** Half way the signal is lost, and that part is shortened: nothing moves on the map meanwhile. */
const SILENT_FROM_S = Math.round((ENTRANCE_M + EXIT_M) / 2 / DEMO_SPEED_MS);
const SILENT_S = 7;
const AFTER_EXIT_S = 10;

function placeAt(meters: number): CarPosition {
  let left = meters;
  for (let i = 1; i < PATH.length; i++) {
    const [a, b] = [PATH[i - 1], PATH[i]];
    const part = haversineMeters(a.lat, a.lng, b.lat, b.lng);
    if (left <= part || i === PATH.length - 1) {
      const share = Math.min(1, left / part);
      return {
        lat: a.lat + (b.lat - a.lat) * share,
        lng: a.lng + (b.lng - a.lng) * share,
        headingDeg: bearingDeg(a, b),
      };
    }
    left -= part;
  }
  throw new Error('Empty path');
}

/** The GPS fix of this second of the demo; 'silent' without a signal, 'over' at the end. */
export function demoFixAt(second: number): CarPosition | 'silent' | 'over' {
  if (second < SILENT_FROM_S) return placeAt(second * DEMO_SPEED_MS);
  const sinceReturn = second - SILENT_FROM_S - SILENT_S;
  if (sinceReturn < 0) return 'silent';
  return sinceReturn > AFTER_EXIT_S ? 'over' : placeAt(EXIT_M + (sinceReturn + 1) * DEMO_SPEED_MS);
}
