import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkForUpdate } from './appUpdate';

const respond = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })));
const latest = { versionCode: 136, versionName: '1.1.0+b36', apk: 'Sync3Launcher-136.apk' };

beforeEach(() => vi.stubGlobal('window', globalThis));
afterEach(() => vi.unstubAllGlobals());

it.each(['35', '9', 'dev'])('offers build 36 to build %s', async (installed) => {
  respond(latest);
  expect(await checkForUpdate(installed)).toEqual({
    version: '1.1.0+b36',
    apkUrl: 'https://nikarmo.github.io/Sync-Launcher/Sync3Launcher-136.apk',
  });
});

it.each(['36', '37'])('stays quiet on build %s', async (installed) => {
  respond(latest);
  expect(await checkForUpdate(installed)).toBeNull();
});

it('reports a missing or broken page as a failed check', async () => {
  respond({}, 404);
  await expect(checkForUpdate('35')).rejects.toThrow('404');
  respond({});
  await expect(checkForUpdate('35')).rejects.toThrow('Invalid');
});
