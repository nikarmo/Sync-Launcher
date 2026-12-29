import { useLauncher } from '../context/LauncherContext';
import { isNavigationApp } from '../data/appCatalog';
import { openNextBeside } from '../lib/openAppWindow';

/**
 * A navigation and another app are shown side by side, which only the navigation screen can do.
 * Returns true when it took the app there; two apps of the same sort replace each other.
 */
export function useOpenBesideWindow() {
  const { installedNativeApps, setActiveTab } = useLauncher();
  return (open: string | undefined | null, packageName: string, uri: string): boolean => {
    if (!open || isNavigationApp(open) === isNavigationApp(packageName)) return false;
    if (!installedNativeApps.some((app) => app.packageName === packageName)) return false;
    openNextBeside({ packageName, uri }, open);
    setActiveTab('nav');
    return true;
  };
}
