import { MapDestination } from '../types/launcher';
import { isRunningInAndroidApk, launchNativeAndroidPackage } from './androidBridge';

export const YANOSIK_PACKAGE = 'pl.neptis.yanosik.mobi.android';

export const NAV_PACKAGES = {
  yanosik: YANOSIK_PACKAGE,
  waze: 'com.waze',
  maps: 'com.google.android.apps.maps',
} as const;

/**
 * Builds universal Android App Link / deep link URLs for launching
 * installed Waze, Google Maps, or Yanosik directly into turn-by-turn navigation.
 */
export function buildWazeUrl(
  destination: MapDestination | null,
  fallbackCenter: { lat: number; lng: number }
): string {
  if (destination) {
    return `https://waze.com/ul?ll=${destination.lat},${destination.lng}&navigate=yes`;
  }
  return `https://waze.com/ul?ll=${fallbackCenter.lat},${fallbackCenter.lng}`;
}

export function buildGoogleMapsUrl(
  destination: MapDestination | null,
  fallbackCenter: { lat: number; lng: number }
): string {
  if (destination) {
    const destParam = encodeURIComponent(`${destination.lat},${destination.lng}`);
    return `https://www.google.com/maps/dir/?api=1&destination=${destParam}&travelmode=driving`;
  }
  return `https://www.google.com/maps/@${fallbackCenter.lat},${fallbackCenter.lng},15z`;
}

export function buildYanosikUrl(
  destination: MapDestination | null,
  fallbackCenter: { lat: number; lng: number }
): string {
  const target = destination ?? fallbackCenter;
  if (isRunningInAndroidApk() && destination) {
    return `yanosik://navigation?lat=${target.lat}&lon=${target.lng}`;
  }
  return `https://yanosik.pl/mapa/?lat=${target.lat}&lon=${target.lng}`;
}

/**
 * On Android APK when no specific route coordinates are set, launches the native
 * Yanosik package directly so there is no intermediate browser hop.
 */
export function tryLaunchYanosikNative(destination: MapDestination | null): boolean {
  if (!isRunningInAndroidApk() || destination) return false;
  return launchNativeAndroidPackage(YANOSIK_PACKAGE);
}

let gmpQuotaExceededLatched = false;

/**
 * Checks whether an SDK or REST error indicates Google Maps Platform quota exhaustion
 * (used to trigger the Demo Key quota notice without false positives).
 */
export function isGmpQuotaError(err: unknown): boolean {
  const msg =
    err instanceof Error
      ? `${err.name} ${err.message}`
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : String(err);
  const upper = msg.toUpperCase();
  return (
    upper.includes('OVER_QUERY_LIMIT') ||
    upper.includes('RESOURCE_EXHAUSTED') ||
    upper.includes('OVERQUOTAMAPERROR') ||
    upper.includes('QUOTAEXCEEDEDERROR') ||
    upper.includes('MAPS DEMO KEY LIMIT REACHED') ||
    upper.includes('DAILY QUOTA FOR MAPS') ||
    upper.includes('429')
  );
}

export function isGmpQuotaExceeded(): boolean {
  return (
    gmpQuotaExceededLatched ||
    Boolean((window as unknown as { __gmpQuotaExceeded?: boolean }).__gmpQuotaExceeded)
  );
}

export function notifyGmpQuotaExceeded(): void {
  gmpQuotaExceededLatched = true;
  (window as unknown as { __gmpQuotaExceeded?: boolean }).__gmpQuotaExceeded = true;
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}
