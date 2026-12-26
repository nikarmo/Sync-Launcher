import { expect, test } from 'vitest';
import { findFmRadioApp, realAppTiles } from './appCatalog';
import { DEFAULT_ANDROID_APPS } from './defaults';

const app = (packageName: string, name = packageName) => ({ name, packageName });
const ids = (installed: ReturnType<typeof app>[], dsp = false) =>
  realAppTiles(DEFAULT_ANDROID_APPS, installed, dsp).map((tile) => tile.id);

test('tiles without an installed app are hidden, own tools stay', () => {
  expect(ids([app('com.waze')])).toEqual(['app-waze', 'app-weather', 'app-calc', 'app-phone-qr']);
  expect(ids([app('com.waze')], true)).toContain('app-dsp');
});

test('camera, OBD2 and radio tiles open the app this head unit really has', () => {
  const tiles = realAppTiles(
    DEFAULT_ANDROID_APPS,
    [app('com.qf.radio', 'Radio'), app('com.ankai.cardvr', 'DVR'), app('com.ovz.carscanner')],
    false
  );
  const pkg = (id: string) => tiles.find((tile) => tile.id === id)?.packageName;
  expect(pkg('app-radio')).toBe('com.qf.radio');
  expect(pkg('app-dashcam')).toBe('com.ankai.cardvr');
  expect(tiles.find((tile) => tile.id === 'app-radio')?.name).toBe('Radio');
  expect(pkg('app-obd')).toBe('com.ovz.carscanner');
});

test('internet radio apps are not taken for the FM tuner', () => {
  expect(findFmRadioApp([app('tunein.player'), app('pl.rmf.fm'), app('com.radio.fmradio')])).toBeNull();
  expect(findFmRadioApp([app('com.android.fmradio')])?.packageName).toBe('com.android.fmradio');
});
