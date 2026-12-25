import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { checkForUpdate, isNewerVersion } from './appUpdate';

beforeEach(() => vi.stubGlobal('window', globalThis));
afterEach(() => vi.unstubAllGlobals());

it.each([
  ['v1.1.0', '1.0.0', true],
  ['1.10.0', '1.9.3', true],
  ['v2.0', '1.9.9', true],
  ['v1.0.0', '1.0.0', false],
  ['v1.0.0', '1.0.0+b17', false],
  ['0.9.9', '1.0.0', false],
])('%s newer than %s: %s', (a, b, expected) => expect(isNewerVersion(a, b)).toBe(expected));

it('offers the APK from a newer release and stays quiet otherwise', async () => {
  const release = (tag: string) =>
    new Response(
      JSON.stringify({
        tag_name: tag,
        assets: [
          { name: 'notes.txt', browser_download_url: 'x', size: 1 },
          { name: 'Sync3Launcher-v1.2.0-debug.apk', browser_download_url: 'https://apk', size: 9 },
        ],
      })
    );
  const fetchMock = vi.fn().mockResolvedValueOnce(release('v1.2.0'));
  vi.stubGlobal('fetch', fetchMock);
  expect(await checkForUpdate('1.0.0')).toEqual({ version: '1.2.0', apkUrl: 'https://apk', sizeBytes: 9 });
  fetchMock.mockResolvedValueOnce(release('v1.0.0'));
  expect(await checkForUpdate('1.0.0')).toBeNull();
  fetchMock.mockResolvedValueOnce(new Response('', { status: 404 }));
  expect(await checkForUpdate('1.0.0')).toBeNull();
  fetchMock.mockResolvedValueOnce(new Response('', { status: 403 }));
  await expect(checkForUpdate('1.0.0')).rejects.toThrow('403');
});
