import { useEffect, useRef, useState } from 'react';
import { haversineMeters, LatLng } from '../lib/geo';
import { createTrackedRoute, TrackedRoute } from '../lib/routeProgress';
import { OsrmStep, turnsFromOsrm } from '../lib/routeTurns';
import { MapDestination, RouteSummary } from '../types/launcher';
import { useTrackedRoute } from './useTrackedRoute';

export interface ShownRoute {
  destKey: string;
  route: TrackedRoute;
}

interface OsrmAnswer {
  routes?: Array<{
    distance?: number;
    duration?: number;
    geometry?: { coordinates?: [number, number][] };
    legs?: Array<{ steps?: OsrmStep[] }>;
  }>;
}

/** Driving route from the car to the destination (OSRM), or null without a destination. */
export function useOsmRoute(
  position: LatLng,
  destination: MapDestination | null,
  onSummary: (summary: RouteSummary) => void
): ShownRoute | null {
  const destId = destination?.id ?? null;
  const destLat = destination?.lat ?? null;
  const destLng = destination?.lng ?? null;
  const destKey = destId === null ? null : `${destId}:${destLat},${destLng}`;
  const { origin, setRoute } = useTrackedRoute(position, destKey, onSummary);

  const [shown, setShown] = useState<ShownRoute | null>(null);
  const shownRef = useRef(shown);
  shownRef.current = shown;

  useEffect(() => {
    if (destKey === null || destLat === null || destLng === null) {
      setShown(null);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const show = (route: TrackedRoute) => {
      setRoute(route);
      setShown({ destKey, route });
    };

    const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng.toFixed(5)},${origin.lat.toFixed(5)};${destLng.toFixed(5)},${destLat.toFixed(5)}?overview=full&geometries=geojson&steps=true`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
        return res.json();
      })
      .then((data: OsrmAnswer) => {
        if (cancelled) return;
        const primary = data?.routes?.[0];
        const geoCoords = primary?.geometry?.coordinates;
        if (!primary || !Array.isArray(geoCoords) || geoCoords.length < 2) {
          throw new Error('No OSRM route');
        }
        show(
          createTrackedRoute(
            geoCoords.map(([lon, lat]) => [lat, lon]),
            primary.distance ?? haversineMeters(origin.lat, origin.lng, destLat, destLng),
            (primary.duration ?? 0) * 1000,
            false,
            turnsFromOsrm(primary.legs?.[0]?.steps ?? [])
          )
        );
      })
      .catch((err: unknown) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return;
        // Rerouting failed (e.g. no signal): keep the route we already have
        const previous = shownRef.current;
        if (previous?.destKey === destKey && !previous.route.isEstimate) {
          setRoute(previous.route);
          return;
        }
        // Fallback direct line & estimated road distance if OSRM server is temporarily busy
        const estRoadDist = haversineMeters(origin.lat, origin.lng, destLat, destLng) * 1.25;
        show(
          createTrackedRoute(
            [
              [origin.lat, origin.lng],
              [destLat, destLng],
            ],
            estRoadDist,
            (estRoadDist / 13.5) * 1000,
            true
          )
        );
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [origin, setRoute, destKey, destLat, destLng]);

  return shown;
}
