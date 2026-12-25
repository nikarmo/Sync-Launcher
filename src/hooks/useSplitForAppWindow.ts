import { useEffect, useRef, useState } from 'react';

/** A touch this close to the focus change means the driver tapped the launcher, not the window's X. */
const TOUCH_WINDOW_MS = 700;

/**
 * Tracks the app shown in a floating window, so the screen can make room for it.
 *
 * Android does not report when another app's window closes. The launcher gets the focus back then;
 * without a touch on the launcher itself that means the window was closed.
 */
export function useSplitForAppWindow() {
  const [packageName, setPackageName] = useState<string | null>(null);
  const confirmedRef = useRef(false);

  const open = (name: string) => {
    confirmedRef.current = false;
    setPackageName(name);
  };
  const close = () => setPackageName(null);

  useEffect(() => {
    if (!packageName) return;
    let lastTouch = -Infinity;
    let timer: number | undefined;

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
        if (performance.now() - lastTouch > 2 * TOUCH_WINDOW_MS) setPackageName(null);
      }, TOUCH_WINDOW_MS);
    };

    window.addEventListener('pointerdown', onTouch, true);
    window.addEventListener('sync3-android-app-window', onResult);
    window.addEventListener('sync3-android-window-focus', onFocus);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', onTouch, true);
      window.removeEventListener('sync3-android-app-window', onResult);
      window.removeEventListener('sync3-android-window-focus', onFocus);
    };
  }, [packageName]);

  return { packageName, open, close };
}
