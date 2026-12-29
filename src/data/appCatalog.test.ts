import { expect, test } from 'vitest';
import { findFmRadioApp, findProjectionApp, findSourcePackages, realAppTiles, opensBeside } from './appCatalog';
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

test('finds ZLink by its package or by the name on the head unit', () => {
  const others = [app('com.waze', 'Waze'), app('com.tplink.tether', 'Tether')];
  const phoneSide = app('com.google.android.projection.gearhead', 'Android Auto');
  expect(findProjectionApp([...others, phoneSide])).toBeNull();
  expect(findProjectionApp([...others, app('com.zjinnova.zlink', 'ZLINK')])?.name).toBe('ZLINK');
  expect(findProjectionApp([phoneSide, app('com.vendor.link', 'Android Auto')])?.packageName).toBe(
    'com.vendor.link'
  );
});

test('YouTube and YouTube Music are told apart, also in modified versions', () => {
  const installed = [
    'com.google.android.apps.youtube.music',
    'com.google.android.apps.youtube.creator',
    'com.google.android.youtube',
    'app.revanced.android.youtube',
    'com.spotify.music',
  ].map((pkg) => app(pkg));
  expect(findSourcePackages('youtube', installed)).toEqual([
    'com.google.android.youtube',
    'app.revanced.android.youtube',
  ]);
  expect(findSourcePackages('ytmusic', installed)).toEqual(['com.google.android.apps.youtube.music']);
});

const [WAZE, MAPS, YOUTUBE, SPOTIFY] = [
  'com.waze',
  'com.google.android.apps.maps',
  'com.google.android.youtube',
  'com.spotify.music',
];

test('a navigation opens beside any other app, also another navigation', () => {
  expect(opensBeside(MAPS, WAZE, null)).toBe(true);
  expect(opensBeside(MAPS, YOUTUBE, null)).toBe(true);
  expect(opensBeside(YOUTUBE, WAZE, null)).toBe(true);
});

test('other apps replace the open one', () => {
  expect(opensBeside(SPOTIFY, YOUTUBE, null)).toBe(false);
  expect(opensBeside(WAZE, WAZE, null)).toBe(false);
});

test('with both halves taken an app replaces the one of its own sort', () => {
  expect(opensBeside(MAPS, YOUTUBE, WAZE)).toBe(true);
  expect(opensBeside(MAPS, WAZE, YOUTUBE)).toBe(false);
  expect(opensBeside(SPOTIFY, WAZE, YOUTUBE)).toBe(true);
  expect(opensBeside(SPOTIFY, YOUTUBE, WAZE)).toBe(false);
});

test('another app replaces the later of two navigations', () => {
  expect(opensBeside(YOUTUBE, WAZE, MAPS)).toBe(true);
});
