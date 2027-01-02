import { useEffect, useRef } from 'react';
import { onLauncherVisible } from '../lib/openAppWindow';

/** Android is still moving the launcher to the front */
const REOPEN_DELAY_MS = 500;

/**
 * Puts the app windows back in their places when the driver returns from a full-screen app, e.g.
 * Android Auto. Depending on the system they stay open, or end up behind the launcher.
 */
export function useReopenOnReturn(reopen: () => void) {
  const reopenRef = useRef(reopen);
  reopenRef.current = reopen;
  useEffect(() => {
    let timer: number | undefined;
    const stopListening = onLauncherVisible((visible, byDriver) => {
      window.clearTimeout(timer);
      // An app that insists on the full screen must not cover the launcher over and over again
      if (visible && byDriver) timer = window.setTimeout(() => reopenRef.current(), REOPEN_DELAY_MS);
    });
    return () => {
      stopListening();
      window.clearTimeout(timer);
    };
  }, []);
}
