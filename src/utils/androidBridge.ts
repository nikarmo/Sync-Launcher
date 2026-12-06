export interface NativeAndroidAppInfo {
  name: string;
  packageName: string;
}

export interface Sync3AndroidBridge {
  isAndroidLauncher?: () => boolean;
  launchPackage?: (packageName: string) => boolean;
  openUrl?: (url: string) => boolean;
  dialNumber?: (phone: string) => boolean;
  getInstalledAppsJson?: () => string;
  setScreenBrightness?: (percent: number) => void;
  adjustSystemVolume?: (delta: number) => void;
}

declare global {
  interface Window {
    Sync3Android?: Sync3AndroidBridge;
  }
}

export function isRunningInAndroidApk(): boolean {
  try {
    return Boolean(window.Sync3Android?.isAndroidLauncher?.());
  } catch {
    return false;
  }
}

export function launchNativeAndroidPackage(packageName: string): boolean {
  try {
    return Boolean(window.Sync3Android?.launchPackage?.(packageName));
  } catch {
    return false;
  }
}

export function dialViaNativeAndroid(phone: string): boolean {
  try {
    return Boolean(window.Sync3Android?.dialNumber?.(phone));
  } catch {
    return false;
  }
}

export function setNativeAndroidBrightness(percent: number): void {
  try {
    window.Sync3Android?.setScreenBrightness?.(percent);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function adjustNativeAndroidVolume(delta: number): void {
  try {
    window.Sync3Android?.adjustSystemVolume?.(delta);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function getInstalledNativeAndroidApps(): NativeAndroidAppInfo[] {
  try {
    const raw = window.Sync3Android?.getInstalledAppsJson?.();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NativeAndroidAppInfo =>
        typeof item?.name === 'string' && typeof item?.packageName === 'string'
    );
  } catch {
    return [];
  }
}
