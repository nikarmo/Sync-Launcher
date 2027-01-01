import type { StyleSpecification } from 'maplibre-gl';
import { describe, expect, it } from 'vitest';
import { adaptStyle, paintChanges, vectorLookFor } from './vectorMapStyle';

const style = {
  version: 8,
  sources: {},
  layers: [
    { id: 'highway_minor', type: 'line', source: 'm', paint: { 'line-color': '#181818', 'line-width': 2 } },
    { id: 'landcover_wood', type: 'fill', source: 'm', paint: { 'fill-pattern': 'wood' } },
    {
      id: 'place_city',
      type: 'symbol',
      source: 'm',
      layout: { 'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name']] },
    },
  ],
} as unknown as StyleSpecification;

describe('adaptStyle', () => {
  const [road, wood, city] = adaptStyle(style, 'navy', 'pl').layers;

  it('recolours the roads and keeps their width', () => {
    expect(road.paint).toMatchObject({ 'line-color': '#2c4365', 'line-width': 2 });
  });
  it('drops patterns, which would cover the colour', () => {
    expect(wood.paint).not.toHaveProperty('fill-pattern');
  });
  it("prefers names in the launcher's language", () => {
    expect(city.layout).toEqual({ 'text-field': ['coalesce', ['get', 'name:pl'], ['get', 'name']] });
  });
});

describe('paintChanges', () => {
  const light = adaptStyle(style, 'light', 'pl');
  const navy = adaptStyle(style, 'navy', 'pl');

  it('lists only what differs between two looks', () => {
    const changes = paintChanges(light, navy);
    expect(changes).toContainEqual({ layer: 'highway_minor', name: 'line-color', value: '#2c4365' });
    expect(changes.some(({ name }) => name === 'line-width')).toBe(false);
    expect(paintChanges(navy, navy)).toEqual([]);
  });
});

describe('vectorLookFor', () => {
  const blue = { dayMap: 'light', nightMap: 'navy', skin: 'sync34-my20-sync4' } as const;

  it('gives the navy map the colours of the blue theme, only at night', () => {
    expect(vectorLookFor(true, blue)).toBe('sync4');
    expect(vectorLookFor(true, { ...blue, skin: 'sync34' })).toBe('navy');
    expect(vectorLookFor(false, blue)).toBe('light');
  });
  it('leaves the other night maps as chosen', () => {
    expect(vectorLookFor(true, { ...blue, nightMap: 'black' })).toBe('black');
    expect(vectorLookFor(true, { ...blue, nightMap: 'dimmed' })).toBeNull();
  });
});
