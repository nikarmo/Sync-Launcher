import { MapDestination } from '../types/launcher';

/**
 * Builds universal Android App Link / deep link URLs for launching
 * installed Waze or Google Maps directly into turn-by-turn navigation.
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
    upper.includes('429')
  );
}

export function notifyGmpQuotaExceeded(): void {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
}
