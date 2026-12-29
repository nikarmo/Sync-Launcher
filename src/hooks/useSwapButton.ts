import { useEffect, useRef } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { hideSwapButton, showSwapButton } from '../utils/androidBridge';

/** Going to another screen takes the button away and puts it back at once. */
const HIDE_DELAY_MS = 300;
let hideTimer: number | undefined;

/**
 * Shows the button that swaps the sides on top of the app windows, between the two halves.
 * Returns false when Android does not let it float; the screen then has to show one of its own.
 */
export function useSwapButton(shown: boolean, onSwap: () => void): boolean {
  const { settings, phonePermissions, calmScreen, isAndroidApk } = useLauncher();
  const floating = isAndroidApk && settings.swapOverApps && phonePermissions.overlay;
  const visible = shown && floating && !calmScreen;
  const onSwapRef = useRef(onSwap);
  onSwapRef.current = onSwap;

  useEffect(() => {
    if (!visible) return;
    window.clearTimeout(hideTimer);
    showSwapButton();
    const onTap = () => onSwapRef.current();
    window.addEventListener('sync3-android-swap', onTap);
    return () => {
      window.removeEventListener('sync3-android-swap', onTap);
      hideTimer = window.setTimeout(hideSwapButton, HIDE_DELAY_MS);
    };
  }, [visible]);

  return floating;
}
