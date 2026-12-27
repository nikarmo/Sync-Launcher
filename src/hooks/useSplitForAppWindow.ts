import { useEffect, useRef, useState } from 'react';
import { forgetAppWindow, isLauncherCovered } from '../lib/openAppWindow';
import { checkLauncherUncovered } from '../utils/androidBridge';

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
 * Android does not report when another app's window closes, so there are two signs of it:
 * - the launcher was covered by a window and is not any more (Android 15+ reports it by itself,
 *   Android 10+ with each touch). Android sometimes skips a window that opens right after another
 *   one closed, so it is also asked again and again while the window is open;
 * - the launcher got the focus back without a touch on the launcher itself.
 */
export function useSplitForAppWindow(
  side: 'left' | 'right',
  /** Returns true to keep the room, because the app is about to open again. */
  onClosed: (packageName: string) => boolean,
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

  const onClosedRef = useRef(onClosed);
  onClosedRef.current = onClosed;
  const [packageName, setPackageName] = useState(alreadyOpen);
  const packageRef = useRef(packageName);
  packageRef.current = packageName;
  const confirmedRef = useRef(false);
  // Tracked also before a window opens: Android reports only changes
  const coveredRef = useRef(isLauncherCovered());
  const reportsAloneRef = useRef(false);
  const openedAtRef = useRef(alreadyOpen ? performance.now() : 0);
  const holdUntilRef = useRef(0);

  useEffect(() => {
    const onCovered = (e: Event) => {
      const { covered, touchX } = (e as CustomEvent<CoveredDetail>).detail;
      coveredRef.current = covered;
      if (touchX === null) reportsAloneRef.current = true;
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
      if (performance.now() < holdUntilRef.current) return;
      window.clearTimeout(timer);
      window.clearTimeout(gone);
      confirmedRef.current = false;
      wasCovered = false;
      openedAtRef.current = performance.now();
      if (onClosedRef.current(packageName)) startLoading();
      else {
        forgetAppWindow();
        setPackageName(null);
      }
    };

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

  /**
   * The app was opened, not closed since, and yet there is no window. Only where Android reports it
   * by itself; elsewhere a missing window can't be told.
   */
  const isWindowMissing = (name: string) =>
    packageRef.current === name && reportsAloneRef.current && !coveredRef.current;

  return { packageName, loading, open, close, hold, isWindowMissing };
}
