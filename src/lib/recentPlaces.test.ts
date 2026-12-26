import { describe, expect, it } from 'vitest';
import {
  addRecentPlace,
  MAX_RECENT_PLACES,
  renameRecentPlace,
  shownRecentPlaces,
} from './recentPlaces';
import type { RecentPlace } from '../types/launcher';

const place = (n: number): RecentPlace => ({
  id: `p${n}`,
  name: `Miejsce ${n}`,
  address: '',
  lat: 50 + n / 100,
  lng: 19,
});
const add = (list: RecentPlace[], ...ns: number[]) =>
  ns.reduce((all, n) => addRecentPlace(all, place(n)), list);
const ids = (list: RecentPlace[]) => list.map((p) => p.id);

describe('recent places', () => {
  it('puts the newest first and each place once', () => {
    expect(ids(add([], 1, 2, 3, 1))).toEqual(['p1', 'p3', 'p2']);
  });
  it('recognises a place under a new id and keeps its own name', () => {
    const named = renameRecentPlace(add([], 1, 2), 'p1', '  Babcia ');
    const list = addRecentPlace(named, { ...place(1), id: 'new', lat: 50.01005 });
    expect(list.map((p) => [p.id, p.name])).toEqual([
      ['new', 'Babcia'],
      ['p2', 'Miejsce 2'],
    ]);
  });
  it('ignores an empty name', () => {
    expect(renameRecentPlace(add([], 1), 'p1', '  ')[0].name).toBe('Miejsce 1');
  });
  it('drops the oldest place without a name of its own', () => {
    const full = renameRecentPlace(
      add([], ...Array.from({ length: MAX_RECENT_PLACES }, (_, i) => i)),
      'p0',
      'Babcia'
    );
    const list = add(full, 50);
    expect(list).toHaveLength(MAX_RECENT_PLACES);
    expect(ids(list)).toContain('p0');
    expect(ids(list)).not.toContain('p1');
    const allNamed = full.map((p) => ({ ...p, renamed: true }));
    expect(ids(add(allNamed, 50))[0]).toBe('p50');
    expect(add(allNamed, 50)).toHaveLength(MAX_RECENT_PLACES);
  });
  it('leaves out Home and Work', () => {
    expect(ids(shownRecentPlaces(add([], 1, 2, 3), { home: place(2), work: null }))).toEqual([
      'p3',
      'p1',
    ]);
  });
});
