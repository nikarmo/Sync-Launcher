import { useCallback, useEffect, useRef, useState } from 'react';
import { RouteSummary } from '../types/launcher';
import { LatLng } from '../lib/geo';
import {
  measureRouteProgress,
  OFF_ROUTE_METERS,
  shouldReroute,
  TrackedRoute,
} from '../lib/routeProgress';

/**
 * Freezes the point a route is requested from, so ordinary GPS fixes do not trigger a new
 * request. The origin only moves for a new destination or after the car leaves the route.
 */
export function useTrackedRoute(
  position: LatLng,
  destKey: string | null,
  onSummary: (summary: RouteSummary) => void
): { origin: LatLng; setRoute: (route: TrackedRoute | null) => void } {
  const [request, setRequest] = useState<{ destKey: string | null; origin: LatLng }>({
    destKey,
    origin: position,
  });
  let current = request;
  if (request.destKey !== destKey) {
    current = { destKey, origin: position };
    setRequest(current);
  }

  const routeRef = useRef<TrackedRoute | null>(null);
  const offRouteFixesRef = useRef(0);
  const requestedAtRef = useRef(0);
  const reportedMetersRef = useRef(0);
  const onSummaryRef = useRef(onSummary);
  useEffect(() => {
    onSummaryRef.current = onSummary;
  });

  const { origin } = current;
  useEffect(() => {
    routeRef.current = null;
    offRouteFixesRef.current = 0;
    requestedAtRef.current = Date.now();
  }, [destKey, origin]);

  const setRoute = useCallback((route: TrackedRoute | null) => {
    routeRef.current = route;
    offRouteFixesRef.current = 0;
    if (route) {
      reportedMetersRef.current = route.distanceMeters;
      onSummaryRef.current({
        distanceMeters: route.distanceMeters,
        durationMillis: route.durationMillis,
      });
    }
  }, []);

  const { lat, lng } = position;
  useEffect(() => {
    const route = routeRef.current;
    if (!route) return;
    const progress = measureRouteProgress(route, { lat, lng });
    offRouteFixesRef.current =
      progress.offRouteMeters > OFF_ROUTE_METERS ? offRouteFixesRef.current + 1 : 0;

    if (shouldReroute(route, offRouteFixesRef.current, Date.now() - requestedAtRef.current)) {
      setRequest({ destKey, origin: { lat, lng } });
      return;
    }
    if (
      offRouteFixesRef.current === 0 &&
      Math.abs(reportedMetersRef.current - progress.distanceMeters) >= 50
    ) {
      reportedMetersRef.current = progress.distanceMeters;
      onSummaryRef.current({
        distanceMeters: progress.distanceMeters,
        durationMillis: progress.durationMillis,
      });
    }
  }, [lat, lng, destKey]);

  return { origin, setRoute };
}
