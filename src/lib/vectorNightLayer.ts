import type L from 'leaflet';
import type { StyleSpecification } from 'maplibre-gl';

export type VectorNightLook = 'black' | 'navy';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';

interface Palette {
  land: string;
  water: string;
  green: string;
  building: string;
  casing: string;
  path: string;
  minor: string;
  major: string;
  motorway: string;
  rail: string;
  streetName: string;
  placeName: string;
}

/** The ready-made colours hide the roads almost completely, so these replace them. */
const PALETTES: Record<VectorNightLook, Palette> = {
  black: {
    land: '#0b0b0c',
    water: '#13212e',
    green: '#101a13',
    building: '#161618',
    casing: '#000000',
    path: '#2a2a2d',
    minor: '#38383c',
    major: '#5b5b61',
    motorway: '#8a7448',
    rail: '#2c2c30',
    streetName: '#b9bac0',
    placeName: '#d6d7dc',
  },
  navy: {
    land: '#0a1424',
    water: '#123052',
    green: '#0d2027',
    building: '#101d33',
    casing: '#050b15',
    path: '#22344f',
    minor: '#2c4365',
    major: '#44689b',
    motorway: '#6f9bd6',
    rail: '#263650',
    streetName: '#b4c6e0',
    placeName: '#d5e2f5',
  },
};

/** Paint of the style's layers, by the start of their id. The first match counts. */
const layerPaint = (c: Palette): [prefix: string, paint: Record<string, unknown>][] => [
  ['background', { 'background-color': c.land }],
  ['water_name', { 'text-color': c.streetName, 'text-halo-color': c.water }],
  ['waterway', { 'line-color': c.water }],
  ['water', { 'fill-color': c.water }],
  ['landuse_residential', { 'fill-opacity': 0 }],
  ['landcover_wood', { 'fill-color': c.green, 'fill-opacity': 1 }],
  ['landuse_park', { 'fill-color': c.green }],
  ['building', { 'fill-color': c.building, 'fill-outline-color': c.building }],
  ['highway_path', { 'line-color': c.path }],
  ['highway_minor', { 'line-color': c.minor, 'line-opacity': 1 }],
  ['highway_major_casing', { 'line-color': c.casing }],
  ['highway_major', { 'line-color': c.major }],
  ['highway_motorway_casing', { 'line-color': c.casing }],
  ['highway_motorway', { 'line-color': c.motorway }],
  ['railway', { 'line-color': c.rail }],
  ['highway_name', { 'text-color': c.streetName, 'text-halo-color': c.land, 'text-halo-width': 1.5 }],
  ['place_', { 'text-color': c.placeName, 'text-halo-color': c.land }],
];

/** Our colours, and names in the launcher's language (or else the local ones) instead of English. */
export function adaptStyle(
  style: StyleSpecification,
  look: VectorNightLook,
  lang: string
): StyleSpecification {
  const paints = layerPaint(PALETTES[look]);
  const adapted: StyleSpecification = JSON.parse(
    JSON.stringify(style).replace(/\["get",\s*"name_en"\]/g, `["get","name:${lang}"]`)
  );
  for (const layer of adapted.layers) {
    const paint = paints.find(([prefix]) => layer.id.startsWith(prefix))?.[1];
    if (!paint) continue;
    // A pattern would cover the colour
    const { 'fill-pattern': _pattern, ...own } = (layer.paint ?? {}) as Record<string, unknown>;
    layer.paint = { ...own, ...paint };
  }
  return adapted;
}

/** A map made dark from the start (OpenFreeMap, free and without a key), drawn by the graphics chip. */
export async function createVectorNightLayer(
  look: VectorNightLook,
  lang: string,
  attribution: string
): Promise<L.Layer> {
  if (!navigator.onLine) throw new Error('Offline');
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('No WebGL 2');
  // Loaded only when needed: the library is larger than the rest of the launcher
  const [response, { maplibreGL }] = await Promise.all([
    fetch(STYLE_URL),
    import('@maplibre/maplibre-gl-leaflet'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ]);
  if (!response.ok) throw new Error(`Map style HTTP ${response.status}`);
  const style = adaptStyle((await response.json()) as StyleSpecification, look, lang);
  return maplibreGL({ style, attributionControl: { customAttribution: attribution } });
}
