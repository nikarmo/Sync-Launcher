import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  forgetAppWindow,
  isLauncherCovered,
  onAppWindowClosed,
  onLauncherVisible,
  setWindowedLayout,
} from '../lib/openAppWindow';
import { checkLauncherUncovered, isAppWindowOpen } from '../utils/androidBridge';

/** A touch this close to the focus change means the driver tapped the launcher, not the window's X. */
const TOUCH_WINDOW_MS = 700;
interface CoveredDetail {
  covered: boolean;
  /** Set when the state comes from a touch; null when Android reported it by itself. */
  touchX: number | null;
}

/** Long enough for most apps to cover the panel under their window. */
const LOADING_MS = 3000;
/** Lets the button under the finger get its click before the layout changes. */
const AFTER_TOUCH_MS = 350;
/** While two windows open one after another, the launcher may be uncovered for a moment. */
const HOLD_MS = 4000;
/** Must leave Android the half second it needs to answer. */
const CHECK_MS = 1500;

/**
 * Tracks the app shown in a floating window, so the screen can make room for it.
 *
 * The launcher owns the window and hears when it closes. Some apps insist on a window of their own,
 * and Android does not report when that one closes, so there are two signs of it:
 * - the launcher was covered by a window and is not any more (Android 15+ reports it by itself,
 *   Android 10+ with each touch). Android sometimes skips a window that opens right after another
 *   one closed, so it is also asked again and again while the window is open;
 * - the launcher got the focus back without a touch on the launcher itself.
 */
export function useSplitForAppWindow(
  side: 'left' | 'right',
  /** An app whose window is open already, from another screen */
  alreadyOpen: string | null = null
) {
  const [loading, setLoading] = useState(alreadyOpen !== null);
  const loadingTimerRef = useRef<number | undefined>(undefined);
  const startLoading = () => {
    window.clearTimeout(loadingTimerRef.current);
    setLoading(true);
    loadingTimerRef.current = window.setTimeout(() => setLoading(false), LOADING_MS);
  };
  useEffect(() => {
    if (alreadyOpen) startLoading();
    return () => window.clearTimeout(loadingTimerRef.current);
  }, []);

  const [packageName, setPackageName] = useState(alreadyOpen);
  const isOpen = packageName !== null;
  useLayoutEffect(() => {
    setWindowedLayout(isOpen);
    return () => setWindowedLayout(false);
  }, [isOpen]);
  const confirmedRef = useRef(false);
  // Tracked also before a window opens: Android reports only changes
  const coveredRef = useRef(isLauncherCovered());
  const openedAtRef = useRef(alreadyOpen ? performance.now() : 0);
  const holdUntilRef = useRef(0);

  useEffect(() => {
    const onCovered = (e: Event) => {
      coveredRef.current = (e as CustomEvent<CoveredDetail>).detail.covered;
    };
    window.addEventListener('sync3-android-covered', onCovered);
    return () => window.removeEventListener('sync3-android-covered', onCovered);
  }, []);

  const open = (name: string) => {
    holdUntilRef.current = 0;
    confirmedRef.current = false;
    openedAtRef.current = performance.now();
    startLoading();
    setPackageName(name);
  };
  const close = () => {
    forgetAppWindow();
    setPackageName(null);
  };
  /** Keeps the split while the window is brought back next to another one. */
  const hold = () => {
    holdUntilRef.current = performance.now() + HOLD_MS;
    startLoading();
  };
  // A full-screen app over the launcher closes nothing, and neither does coming back from it
  useEffect(
    () =>
      onLauncherVisible((visible, byDriver) => {
        if (byDriver) holdUntilRef.current = visible ? performance.now() + HOLD_MS : Infinity;
      }),
    []
  );

  useEffect(() => {
    if (!packageName) return;
    let lastTouch = -Infinity;
    let timer: number | undefined;
    let gone: number | undefined;
    let wasCovered = coveredRef.current;
    const isOpening = () => performance.now() - openedAtRef.current < LOADING_MS;
    const checks = window.setInterval(() => {
      if (!isOpening()) checkLauncherUncovered();
    }, CHECK_MS);
    const windowClosed = () => {
      // Only hidden behind the launcher
      if (performance.now() < holdUntilRef.current || isAppWindowOpen(packageName)) return;
      close();
    };
    const stopListening = onAppWindowClosed((closed) => {
      if (closed === packageName) close();
    });

    // A finger may rest on a button for long, and the button only works once it is lifted
    let pressed = false;
    let closesWhenLifted = false;
    const closeAfterTouch = () => {
      closesWhenLifted = false;
      gone = window.setTimeout(windowClosed, AFTER_TOUCH_MS);
    };
    const onTouch = () => {
      lastTouch = performance.now();
      pressed = true;
    };
    const onLifted = () => {
      pressed = false;
      if (closesWhenLifted) closeAfterTouch();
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
      const { covered, touchX } = (e as CustomEvent<CoveredDetail>).detail;
      window.clearTimeout(gone);
      closesWhenLifted = false;
      if (covered) {
        wasCovered = true;
        return;
      }
      const onWindowHalf = touchX !== null && (side === 'right' ? touchX >= 0.5 : touchX < 0.5);
      // The window's half has its own buttons for a window hidden behind the launcher
      const seenOpen = wasCovered || (touchX === null && !isOpening());
      if (!seenOpen || onWindowHalf) return;
      if (touchX === null) windowClosed();
      else if (pressed) closesWhenLifted = true;
      else closeAfterTouch();
    };

    window.addEventListener('pointerdown', onTouch, true);
    window.addEventListener('pointerup', onLifted, true);
    window.addEventListener('pointercancel', onLifted, true);
    window.addEventListener('sync3-android-covered', onCovered);
    window.addEventListener('sync3-android-app-window', onResult);
    window.addEventListener('sync3-android-window-focus', onFocus);
    return () => {
      stopListening();
      window.clearInterval(checks);
      window.clearTimeout(timer);
      window.clearTimeout(gone);
      window.removeEventListener('sync3-android-covered', onCovered);
      window.removeEventListener('pointerdown', onTouch, true);
      window.removeEventListener('pointerup', onLifted, true);
      window.removeEventListener('pointercancel', onLifted, true);
      window.removeEventListener('sync3-android-app-window', onResult);
      window.removeEventListener('sync3-android-window-focus', onFocus);
    };
  }, [packageName, side]);

  return { packageName, loading, open, close, hold };
}
