import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchNativeRadioMetadata } from './androidBridge';

afterEach(() => vi.unstubAllGlobals());

describe('fetchNativeRadioMetadata', () => {
  it('calls the bridge as its own method, which Android requires', async () => {
    const page = Object.assign(new EventTarget(), {
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
      Sync3Android: {
        requestRadioMetadataAsync(this: unknown, requestId: string) {
          if (this !== page.Sync3Android) throw new Error("Java bridge method can't be invoked");
          const detail = { requestId, apiBody: '{"data":[]}', icyTitle: '' };
          setTimeout(() => page.dispatchEvent(Object.assign(new Event('sync3-radio-meta'), { detail })));
        },
      },
    });
    vi.stubGlobal('window', page);
    expect((await fetchNativeRadioMetadata('', 'https://example.com'))?.apiBody).toBe('{"data":[]}');
  });
});
