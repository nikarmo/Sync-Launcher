import { describe, expect, it } from 'vitest';
import { moveAppTo, sortAppsByName } from './appOrder';

const list = (ids: string) => [...ids].map((id) => ({ id }));
const ids = (apps: { id: string }[]) => apps.map((app) => app.id).join('');

describe('moveAppTo', () => {
  it('takes the place of the other app in both directions', () => {
    expect(ids(moveAppTo(list('abcde'), 'b', 'd'))).toBe('acdbe');
    expect(ids(moveAppTo(list('abcde'), 'd', 'a'))).toBe('dabce');
  });

  it('keeps the list when an app is gone or stays in its place', () => {
    const apps = list('abc');
    expect(moveAppTo(apps, 'x', 'a')).toBe(apps);
    expect(moveAppTo(apps, 'a', 'x')).toBe(apps);
    expect(moveAppTo(apps, 'a', 'a')).toBe(apps);
  });
});

describe('sortAppsByName', () => {
  it('sorts by the Polish alphabet, whatever the case', () => {
    const names = ['Żabka', 'waze', 'Łódź', 'Mapy', 'Lidl', 'APCOA'].map((name) => ({ name }));
    expect(sortAppsByName(names, 'pl').map((app) => app.name)).toEqual([
      'APCOA',
      'Lidl',
      'Łódź',
      'Mapy',
      'waze',
      'Żabka',
    ]);
  });

  it('goes by the name on the screen when it differs from the saved one', () => {
    const apps = [{ name: 'Mapy' }, { name: 'QR Code' }];
    const shown = (app: { name: string }) => (app.name === 'QR Code' ? 'Kod QR' : app.name);
    expect(sortAppsByName(apps, 'pl', shown).map(shown)).toEqual(['Kod QR', 'Mapy']);
  });
});
