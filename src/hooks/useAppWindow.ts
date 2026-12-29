import { RefObject } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { isWindowedLayout, rememberAppWindow, setWindowedLayout } from '../lib/openAppWindow';
import { AndroidAppItem } from '../types/launcher';
import { canOpenAppsInWindow, openAppInWindow } from '../utils/androidBridge';

/** Opens apps in a floating window over `target`, or full screen while windows are switched off. */
export function useAppWindow(
  target: RefObject<HTMLElement | null>,
  onOpening?: (packageName: string) => void,
  /** Returns true when it opened the app itself, in another place */
  openElsewhere?: (packageName: string, uri: string) => boolean,
  /** A window is open already, so other apps go to windows as well */
  isOpen = false
) {
  const { settings, updateSettings, launchAndroidApp } = useLauncher();
  const available = canOpenAppsInWindow();
  const enabled = available && (settings.homeAppsInWindow || isOpen);

  /** `always` when the driver has chosen a window for this app */
  const openPackage = (packageName: string, uri = '', always = false): boolean => {
    if (!(always ? available : enabled) || !target.current) return false;
    if (openElsewhere?.(packageName, uri)) return true;
    const wasWindowed = isWindowedLayout();
    setWindowedLayout(true);
    const opening = openAppInWindow(packageName, target.current, uri);
    if (opening) {
      rememberAppWindow(packageName);
      onOpening?.(packageName);
    } else {
      setWindowedLayout(wasWindowed);
    }
    return opening;
  };

  const openApp = (app: AndroidAppItem) => {
    // The equalizer tile looks up the head unit's own DSP app
    const windowed = app.module !== 'equalizer' && openPackage(app.packageName);
    if (!windowed) launchAndroidApp(app);
  };

  const toggle = () => updateSettings({ homeAppsInWindow: !settings.homeAppsInWindow });

  return { available, enabled, openPackage, openApp, toggle };
}
