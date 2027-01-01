import type * as MapLibre from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';
import type { LauncherSettings } from '../types/launcher';

export type VectorLook = 'light' | 'black' | 'navy' | 'sync4';

/** Buildings with their height, hidden until the 3D view shows them. */
export const BUILDINGS_3D = 'building-3d';

const STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';

interface Palette {
  land: string;
  water: string;
  green: string;
  building: string;
  /** Buildings in the 3D view */
  block: string;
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
const PALETTES: Record<VectorLook, Palette> = {
  light: {
    land: '#e9eff6',
    water: '#a8cdec',
    green: '#d2e6d3',
    building: '#d9e2ec',
    block: '#d3deea',
    casing: '#a9b9cb',
    path: '#cfd9e4',
    minor: '#ffffff',
    major: '#ffffff',
    motorway: '#f8c663',
    rail: '#bcc8d5',
    streetName: '#3c4c61',
    placeName: '#1c2b40',
  },
  black: {
    land: '#0b0b0c',
    water: '#13212e',
    green: '#101a13',
    building: '#161618',
    block: '#2b2b2f',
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
    block: '#1d3354',
    casing: '#050b15',
    path: '#22344f',
    minor: '#2c4365',
    major: '#44689b',
    motorway: '#6f9bd6',
    rail: '#263650',
    streetName: '#b4c6e0',
    placeName: '#d5e2f5',
  },
  sync4: {
    land: '#10203c',
    water: '#33598f',
    green: '#0c4238',
    building: '#0a1930',
    block: '#1b385f',
    casing: '#081222',
    path: '#25374c',
    minor: '#3a4d68',
    major: '#537cba',
    motorway: '#92969d',
    rail: '#2a3a52',
    streetName: '#c0cad8',
    placeName: '#d8e1ee',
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
  look: VectorLook,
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
  // The default light leaves walls almost black next to a light roof
  adapted.light = { anchor: 'viewport', intensity: 0.2 };
  const labels = adapted.layers.findIndex((layer) => layer.type === 'symbol' && layer.id.startsWith('highway_name'));
  adapted.layers.splice(labels < 0 ? adapted.layers.length : labels, 0, {
    id: BUILDINGS_3D,
    type: 'fill-extrusion',
    source: 'openmaptiles',
    'source-layer': 'building',
    minzoom: 14,
    filter: ['!=', ['get', 'hide_3d'], true],
    layout: { visibility: 'none' },
    paint: {
      'fill-extrusion-color': PALETTES[look].block,
      'fill-extrusion-height': ['get', 'render_height'],
      'fill-extrusion-base': ['get', 'render_min_height'],
      'fill-extrusion-opacity': 0.75,
    },
  });
  return adapted;
}

/** Paint that differs between two looks of the same map. */
export function paintChanges(from: StyleSpecification, to: StyleSpecification) {
  const old = new Map(from.layers.map((layer) => [layer.id, (layer.paint ?? {}) as Record<string, unknown>]));
  return to.layers.flatMap((layer) => {
    const before = old.get(layer.id) ?? {};
    const after = (layer.paint ?? {}) as Record<string, unknown>;
    return [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .filter((name) => JSON.stringify(before[name]) !== JSON.stringify(after[name]))
      .map((name) => ({ layer: layer.id, name, value: after[name] }));
  });
}

export interface VectorMap {
  gl: Pick<typeof MapLibre, 'Map' | 'Marker' | 'LngLatBounds'>;
  style: StyleSpecification;
  lang: string;
}

const loaded = new Map<string, Promise<VectorMap>>();

/** Kept for the other looks: in a tunnel the map turns dark just when the connection is gone. */
let baseStyle: Promise<StyleSpecification> | null = null;

async function fetchStyle(): Promise<StyleSpecification> {
  if (!navigator.onLine) throw new Error('Offline');
  const response = await fetch(STYLE_URL);
  if (!response.ok) throw new Error(`Map style HTTP ${response.status}`);
  return (await response.json()) as StyleSpecification;
}

function loadStyle(): Promise<StyleSpecification> {
  baseStyle ??= fetchStyle().catch((error) => {
    baseStyle = null;
    throw error;
  });
  return baseStyle;
}

async function load(look: VectorLook, lang: string): Promise<VectorMap> {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('No WebGL 2');
  // Loaded only when needed: the library is larger than the rest of the launcher
  const [base, gl] = await Promise.all([
    loadStyle(),
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ]);
  const style = adaptStyle(base, look, lang);
  return { gl: gl.default ?? gl, style, lang };
}

/** Map library and style (OpenFreeMap, free and without a key). Rejects offline and without WebGL 2. */
export function loadVectorMap(look: VectorLook, lang: string): Promise<VectorMap> {
  const key = `${look}|${lang}`;
  let result = loaded.get(key);
  if (!result) {
    result = load(look, lang);
    loaded.set(key, result);
    result.catch(() => loaded.delete(key));
  }
  return result;
}

/** The map drawn from vector data for the current theme, or null for the plain map pictures. */
export function vectorLookFor(
  isDark: boolean,
  settings: Pick<LauncherSettings, 'dayMap' | 'nightMap' | 'skin'>
): VectorLook | null {
  if (isDark) {
    // The navy map takes the colours of the blue theme
    if (settings.nightMap === 'navy' && settings.skin === 'sync34-my20-sync4') return 'sync4';
    return settings.nightMap === 'dimmed' ? null : settings.nightMap;
  }
  return settings.dayMap === 'light' ? 'light' : null;
}
