import type { MapDestination, RecentPlace, SavedPlaces } from '../types/launcher';
import { haversineMeters } from './geo';

export const MAX_RECENT_PLACES = 10;
/** The search gives the same place a new id from time to time. */
const SAME_PLACE_M = 15;

const isSamePlace = (a: MapDestination, b: MapDestination) =>
  a.id === b.id || haversineMeters(a.lat, a.lng, b.lat, b.lng) <= SAME_PLACE_M;

/** Puts the place first. The name given by the driver stays. */
export function addRecentPlace(list: RecentPlace[], dest: MapDestination): RecentPlace[] {
  const known = list.find((place) => isSamePlace(place, dest));
  const { id, name, address, lat, lng } = dest;
  const entry: RecentPlace = known?.renamed
    ? { ...known, id }
    : { id, name, address, lat, lng };
  const next = [entry, ...list.filter((place) => place !== known)];
  if (next.length <= MAX_RECENT_PLACES) return next;
  // Places with a name of their own are the last to go
  const oldest = next.map((place) => Boolean(place.renamed)).lastIndexOf(false);
  return next.filter((_, i) => i !== (oldest > 0 ? oldest : next.length - 1));
}

export function renameRecentPlace(list: RecentPlace[], id: string, name: string): RecentPlace[] {
  const trimmed = name.trim();
  if (!trimmed) return list;
  return list.map((place) =>
    place.id === id && place.name !== trimmed ? { ...place, name: trimmed, renamed: true } : place
  );
}

/** Home and Work have buttons of their own. */
export function shownRecentPlaces(list: RecentPlace[], saved: SavedPlaces): RecentPlace[] {
  return list.filter((place) =>
    [saved.home, saved.work].every((quick) => !quick || !isSamePlace(place, quick))
  );
}
