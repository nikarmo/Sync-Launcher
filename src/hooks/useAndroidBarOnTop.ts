import { useEffect, useState } from 'react';
import { isAndroidBarOnTop } from '../utils/androidBridge';

/**
 * Android puts its own bar over the launcher's while an app is in a window, and no app can prevent
 * that. Its signal and battery would lie on ours.
 */
export function useAndroidBarOnTop(): boolean {
  const [onTop, setOnTop] = useState(isAndroidBarOnTop);
  useEffect(() => {
    const read = () => setOnTop(isAndroidBarOnTop());
    read();
    window.addEventListener('sync3-android-bar', read);
    return () => window.removeEventListener('sync3-android-bar', read);
  }, []);
  return onTop;
}
