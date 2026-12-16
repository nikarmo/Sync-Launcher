import { useCallback, useEffect, useRef, useState } from 'react';
import { MapDestination } from '../types/launcher';

interface NominatimItem {
  place_id: number;
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  address?: {
    road?: string;
    house_number?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    country?: string;
  };
}

export interface UseOsmSearchReturn {
  results: MapDestination[];
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
  clear: () => void;
}

/**
 * Debounced OpenStreetMap Nominatim place & address search hook.
 * Biases search around the driver's current position without locking out global queries.
 */
export function useOsmSearch(
  inputString: string,
  biasLat?: number,
  biasLng?: number,
  lang: 'pl' | 'en' = 'pl'
): UseOsmSearchReturn {
  const [results, setResults] = useState<MapDestination[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const lastKeyRef = useRef<string | null>(null);

  const trimmed = inputString.trim();
  const biasKey =
    biasLat != null && biasLng != null ? `${biasLat.toFixed(2)},${biasLng.toFixed(2)}` : '';

  useEffect(() => {
    if (trimmed.length < 2) {
      lastKeyRef.current = null;
      setResults((prev) => (prev.length > 0 ? [] : prev));
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${biasKey}::${lang}::${retryCount}`;
    if (lastKeyRef.current === requestKey) return;

    const controller = new AbortController();
    let active = true;

    const timerId = window.setTimeout(async () => {
      if (!active) return;
      lastKeyRef.current = requestKey;
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams({
          format: 'jsonv2',
          addressdetails: '1',
          limit: '6',
          q: trimmed,
          'accept-language': lang,
        });

        if (biasLat != null && biasLng != null) {
          const delta = 0.65;
          params.set(
            'viewbox',
            `${(biasLng - delta).toFixed(4)},${(biasLat + delta).toFixed(4)},${(biasLng + delta).toFixed(4)},${(biasLat - delta).toFixed(4)}`
          );
        }

        const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
          signal: controller.signal,
          headers: {
            Accept: 'application/json',
          },
        });

        if (!res.ok) {
          throw new Error(`Nominatim HTTP ${res.status}`);
        }

        const data = (await res.json()) as NominatimItem[];
        if (!active) return;

        const mapped: MapDestination[] = (Array.isArray(data) ? data : [])
          .map((item) => {
            const lat = Number(item.lat);
            const lng = Number(item.lon);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

            const parts = item.display_name.split(',').map((p) => p.trim()).filter(Boolean);
            const addr = item.address;
            const streetLabel = addr?.road
              ? `${addr.road}${addr.house_number ? ` ${addr.house_number}` : ''}`
              : '';
            const primaryName = item.name?.trim() || streetLabel || parts[0] || trimmed;
            const secondaryAddress = parts
              .filter((p, idx) => idx > 0 || p.toLowerCase() !== primaryName.toLowerCase())
              .slice(0, 3)
              .join(', ');

            return {
              id: `osm-${item.place_id}`,
              name: primaryName,
              address: secondaryAddress || item.display_name,
              lat,
              lng,
            };
          })
          .filter((item): item is MapDestination => item !== null);

        setResults(mapped);
        setIsLoading(false);
      } catch (err: unknown) {
        if (!active || (err instanceof DOMException && err.name === 'AbortError')) return;
        setResults([]);
        setIsLoading(false);
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [trimmed, biasKey, biasLat, biasLng, lang, retryCount]);

  const retry = useCallback(() => {
    lastKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const clear = useCallback(() => {
    lastKeyRef.current = null;
    setResults([]);
    setError(null);
    setIsLoading(false);
  }, []);

  return { results, isLoading, error, retry, clear };
}
