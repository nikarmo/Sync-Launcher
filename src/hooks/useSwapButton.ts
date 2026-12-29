import { useEffect, useRef } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { hideSwapButton, showSwapButton, SwapButtonPlace } from '../utils/androidBridge';

/** Going to another screen takes the button away and puts it back at once. */
const HIDE_DELAY_MS = 300;
let hideTimer: number | undefined;

/**
 * Shows the button that swaps the sides on top of the app windows, by the line between the halves.
 * It needs to know which halves have a window, or null when none is open.
 * Returns false when Android does not let it float; the screen then has to show one of its own.
 */
export function useSwapButton(windows: SwapButtonPlace | null, onSwap: () => void): boolean {
  const { settings, phonePermissions, calmScreen, isAndroidApk } = useLauncher();
  const floating = isAndroidApk && settings.swapOverApps && phonePermissions.overlay;
  const place = floating && !calmScreen ? windows : null;
  const onSwapRef = useRef(onSwap);
  onSwapRef.current = onSwap;

  useEffect(() => {
    if (!place) return;
    window.clearTimeout(hideTimer);
    showSwapButton(place);
    const onTap = () => onSwapRef.current();
    window.addEventListener('sync3-android-swap', onTap);
    return () => {
      window.removeEventListener('sync3-android-swap', onTap);
      hideTimer = window.setTimeout(hideSwapButton, HIDE_DELAY_MS);
    };
  }, [place]);

  return floating;
}
