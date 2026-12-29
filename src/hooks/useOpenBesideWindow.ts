import { useLauncher } from '../context/LauncherContext';
import { opensBeside } from '../data/appCatalog';
import { findWindowOverMap, openNextBeside } from '../lib/openAppWindow';

/**
 * A navigation is shown side by side with another app, which only the navigation screen can do.
 * Returns true when it took the app there; other apps replace each other.
 */
export function useOpenBesideWindow() {
  const { installedNativeApps, setActiveTab } = useLauncher();
  return (open: string | undefined | null, packageName: string, uri: string): boolean => {
    if (!open || !opensBeside(packageName, open, findWindowOverMap())) return false;
    if (!installedNativeApps.some((app) => app.packageName === packageName)) return false;
    openNextBeside({ packageName, uri }, open);
    setActiveTab('nav');
    return true;
  };
}
