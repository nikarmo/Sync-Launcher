import { AndroidAppItem } from '../types/launcher';

/** Puts an app in the place of another one; those between them move by one. */
export function moveAppTo<T extends Pick<AndroidAppItem, 'id'>>(apps: T[], id: string, placeOfId: string): T[] {
  const from = apps.findIndex((app) => app.id === id);
  const to = apps.findIndex((app) => app.id === placeOfId);
  if (from < 0 || to < 0 || from === to) return apps;
  const moved = [...apps];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved;
}

export function sortAppsByName<T extends Pick<AndroidAppItem, 'name'>>(
  apps: T[],
  lang: string,
  nameOf: (app: T) => string = (app) => app.name
): T[] {
  const { compare } = new Intl.Collator(lang, { sensitivity: 'base', numeric: true });
  return [...apps].sort((a, b) => compare(nameOf(a), nameOf(b)));
}
