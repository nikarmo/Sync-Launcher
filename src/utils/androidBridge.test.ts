import { afterEach, describe, expect, it, vi } from 'vitest';
import { closeAppWindow, fetchNativeRadioMetadata, openAppInWindow } from './androidBridge';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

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

describe('openAppInWindow', () => {
  const setup = () => {
    vi.useFakeTimers();
    const openInWindow = vi.fn(() => true);
    const page = Object.assign(new EventTarget(), {
      innerWidth: 1000,
      innerHeight: 600,
      Sync3Android: { openInWindow, closeWindow: vi.fn() },
    });
    vi.stubGlobal('window', page);
    const target = {
      isConnected: true,
      getBoundingClientRect: () => ({ left: 500, top: 60, right: 1000, bottom: page.innerHeight - 90 }),
    } as unknown as Element;
    const shrink = () => {
      page.innerHeight = 500;
      page.dispatchEvent(new Event('resize'));
      vi.advanceTimersByTime(1000);
    };
    return { page, openInWindow, target, shrink };
  };

  it('places the window again when Android bars make the page smaller', () => {
    const { openInWindow, target, shrink } = setup();
    openAppInWindow('com.app', target, 'geo:1,2');
    shrink();
    expect(openInWindow.mock.calls).toEqual([
      ['com.app', 'geo:1,2', 0.5, 0.1, 1, 0.85],
      ['com.app', '', 0.5, 0.12, 1, 0.82],
    ]);
  });

  it('leaves the window alone later, after closing it and behind a full-screen app', () => {
    const { page, openInWindow, target, shrink } = setup();
    openAppInWindow('com.app', target);
    vi.advanceTimersByTime(5000);
    shrink();
    openAppInWindow('com.app', target);
    closeAppWindow('com.app');
    shrink();
    openAppInWindow('com.app', target);
    page.dispatchEvent(Object.assign(new Event('sync3-android-visible'), { detail: { visible: false } }));
    shrink();
    expect(openInWindow).toHaveBeenCalledTimes(3);
  });
});
