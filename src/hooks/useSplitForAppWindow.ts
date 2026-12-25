import { useEffect, useRef, useState } from 'react';

/** A touch this close to the focus change means the driver tapped the launcher, not the window's X. */
const TOUCH_WINDOW_MS = 700;
/** Lets the button under the finger get its click before the layout changes. */
const AFTER_TOUCH_MS = 350;

/**
 * Tracks the app shown in a floating window, so the screen can make room for it.
 *
 * Android does not report when another app's window closes, so there are two signs of it:
 * - the launcher was covered by a window and is not any more (Android 15+ reports it by itself,
 *   Android 10+ with each touch);
 * - the launcher got the focus back without a touch on the launcher itself.
 */
export function useSplitForAppWindow(
  side: 'left' | 'right',
  /** Returns true to keep the room, because the app is about to open again. */
  onClosed: (packageName: string) => boolean
) {
  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;
  const [packageName, setPackageName] = useState<string | null>(null);
  const confirmedRef = useRef(false);
  const wasCoveredRef = useRef(false);

  const open = (name: string) => {
    if (name !== packageName) wasCoveredRef.current = false;
    confirmedRef.current = false;
    setPackageName(name);
  };
  const close = () => setPackageName(null);

  useEffect(() => {
    if (!packageName) return;
    let lastTouch = -Infinity;
    let timer: number | undefined;
    let gone: number | undefined;
    const windowClosed = () => {
      if (!confirmedRef.current) return;
      confirmedRef.current = false;
      wasCoveredRef.current = false;
      if (!onClosedRef.current(packageName)) setPackageName(null);
    };

    const onTouch = () => {
      lastTouch = performance.now();
    };
    const onResult = (e: Event) => {
      if ((e as CustomEvent<{ windowed: boolean }>).detail.windowed) confirmedRef.current = true;
      else setPackageName(null);
    };
    const onFocus = (e: Event) => {
      window.clearTimeout(timer);
      if (!(e as CustomEvent<{ focused: boolean }>).detail.focused || !confirmedRef.current) return;
      timer = window.setTimeout(() => {
        if (performance.now() - lastTouch > 2 * TOUCH_WINDOW_MS) windowClosed();
      }, TOUCH_WINDOW_MS);
    };

    const onCovered = (e: Event) => {
      const { covered, touchX } = (e as CustomEvent<{ covered: boolean; touchX: number | null }>)
        .detail;
      window.clearTimeout(gone);
      if (covered) {
        wasCoveredRef.current = true;
        return;
      }
      const onWindowHalf = touchX !== null && (side === 'right' ? touchX >= 0.5 : touchX < 0.5);
      // The window's half has its own buttons for a window hidden behind the launcher
      if (!wasCoveredRef.current || !confirmedRef.current || onWindowHalf) return;
      gone = window.setTimeout(windowClosed, touchX === null ? 0 : AFTER_TOUCH_MS);
    };

    window.addEventListener('pointerdown', onTouch, true);
    window.addEventListener('sync3-android-covered', onCovered);
    window.addEventListener('sync3-android-app-window', onResult);
    window.addEventListener('sync3-android-window-focus', onFocus);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(gone);
      window.removeEventListener('sync3-android-covered', onCovered);
      window.removeEventListener('pointerdown', onTouch, true);
      window.removeEventListener('sync3-android-app-window', onResult);
      window.removeEventListener('sync3-android-window-focus', onFocus);
    };
  }, [packageName, side]);

  return { packageName, open, close };
}
