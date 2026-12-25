import { RefObject } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { AndroidAppItem } from '../types/launcher';
import { canOpenAppsInWindow, openAppInWindow } from '../utils/androidBridge';

/** Opens apps in a floating window over `target`, or full screen while windows are switched off. */
export function useAppWindow(
  target: RefObject<HTMLElement | null>,
  onOpening?: (packageName: string) => void
) {
  const { settings, updateSettings, launchAndroidApp } = useLauncher();
  const available = canOpenAppsInWindow();
  const enabled = available && settings.homeAppsInWindow;

  const openPackage = (packageName: string, uri = ''): boolean => {
    if (!enabled || !target.current) return false;
    const opening = openAppInWindow(packageName, target.current, uri);
    if (opening) onOpening?.(packageName);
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
