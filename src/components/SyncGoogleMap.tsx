import React, { useCallback, useEffect, useRef, useState } from 'react';
import { takeRouteOverview } from '../lib/routeOverview';
import {
  AdvancedMarker,
  Map as GoogleMap,
  MapCameraChangedEvent,
  useApiLoadingStatus,
  APILoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { useLauncher, useNav } from '../context/LauncherContext';
import { useTrackedRoute } from '../hooks/useTrackedRoute';
import { haversineMeters } from '../lib/geo';
import { createTrackedRoute } from '../lib/routeProgress';
import { GOOGLE_MAPS_API_KEY } from '../lib/mapsKey';
import { SyncOsmMap } from './SyncOsmMap';
import { isGmpQuotaError, isGmpQuotaExceeded, notifyGmpQuotaExceeded } from '../utils/navHandoff';
import { RouteSummary } from '../types/launcher';

interface GoogleMapErrorBoundaryProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
}

interface GoogleMapErrorBoundaryState {
  hasError: boolean;
}

class GoogleMapErrorBoundary extends React.Component<
  GoogleMapErrorBoundaryProps,
  GoogleMapErrorBoundaryState
> {
  state: GoogleMapErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): GoogleMapErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    if (isGmpQuotaError(error)) {
      notifyGmpQuotaExceeded();
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface RouteOverlayProps {
  compact: boolean;
  originLat: number;
  originLng: number;
  destLat: number;
  destLng: number;
  onSummary: (summary: RouteSummary | null) => void;
  onError?: (msg: string | null) => void;
}

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

/**
 * Computes and renders a driving route polyline via Routes API (Route.computeRoutes).
 * Uses strict primitive dependencies, inFlightRef sharing, and latched error handling.
 */
const LiveRouteOverlay: React.FC<RouteOverlayProps> = ({
  compact,
  originLat: carLat,
  originLng: carLng,
  destLat,
  destLng,
  onSummary,
  onError,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);
  const onSummaryRef = useRef(onSummary);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onSummaryRef.current = onSummary;
    onErrorRef.current = onError;
  });

  const destKey = `${destLat.toFixed(5)},${destLng.toFixed(5)}`;
  const {
    origin: { lat: originLat, lng: originLng },
    setRoute,
  } = useTrackedRoute({ lat: carLat, lng: carLng }, destKey, onSummary);
  const originKey = `${originLat.toFixed(5)},${originLng.toFixed(5)}`;

  useEffect(() => {
    if (!routesLib || !map) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      return;
    }

    const requestKey = `${originKey}->${destKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: ComputeRoutesPromise;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    onErrorRef.current?.(null);

    activePromise
      .then((response) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;

        const primaryRoute = response?.routes?.[0];
        if (!primaryRoute) {
          onSummaryRef.current(null);
          onErrorRef.current?.('No driving route found for this destination.');
          return;
        }

        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#38bdf8',
            strokeOpacity: 0.95,
            strokeWeight: 6,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        // Frame the whole route once; a reroute must not undo the driver's zoom.
        // The small map on the Home screen always stays with the car.
        if (primaryRoute.viewport && !compact && takeRouteOverview(destKey)) {
          map.fitBounds(primaryRoute.viewport, 60);
        }

        const distanceMeters = primaryRoute.distanceMeters ?? 0;
        const durationMillis = primaryRoute.durationMillis ?? 0;
        const points = (primaryRoute.path ?? []).map((p): [number, number] => [p.lat, p.lng]);
        if (points.length >= 2) {
          setRoute(createTrackedRoute(points, distanceMeters, durationMillis));
        } else {
          onSummaryRef.current({ distanceMeters, durationMillis });
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = null;
        // Rough estimate for now; useTrackedRoute asks again after a while
        const estimateMeters = haversineMeters(originLat, originLng, destLat, destLng) * 1.25;
        setRoute(
          createTrackedRoute(
            [
              [originLat, originLng],
              [destLat, destLng],
            ],
            estimateMeters,
            (estimateMeters / 13.5) * 1000,
            true
          )
        );
        if (isGmpQuotaError(err)) {
          notifyGmpQuotaExceeded();
        }
        console.error('Error computing routes:', err);
        onErrorRef.current?.(
          err instanceof Error ? err.message : 'Unable to compute driving route.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, originLat, originLng, destLat, destLng, setRoute]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

interface MapCameraSyncProps {
  centerLat: number;
  centerLng: number;
  zoom: number;
  tilt: number;
}

const MapCameraSync: React.FC<MapCameraSyncProps> = ({ centerLat, centerLng, zoom, tilt }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    map.setZoom(zoom);
  }, [map, zoom]);

  useEffect(() => {
    if (!map) return;
    map.setTilt(tilt);
  }, [map, tilt]);

  useEffect(() => {
    if (!map) return;
    map.panTo({ lat: centerLat, lng: centerLng });
  }, [map, centerLat, centerLng]);

  return null;
};

interface SyncGoogleMapProps {
  compact?: boolean;
  onMapClick?: () => void;
  onRouteError?: (msg: string | null) => void;
}

const SyncGoogleMapInner: React.FC<SyncGoogleMapProps & { quotaExceeded: boolean }> = ({
  compact = false,
  onMapClick,
  onRouteError,
  quotaExceeded,
}) => {
  const { isDark, settings, updateNav, setRouteSummary } = useLauncher();
  const { nav } = useNav();
  const loadingStatus = useApiLoadingStatus();
  const [hasDragged, setHasDragged] = useState(false);

  const handleCameraChanged = useCallback(
    (ev: MapCameraChangedEvent) => {
      if (compact) return;
      const nextZoom = ev.detail.zoom;
      if (typeof nextZoom === 'number' && Math.abs(nextZoom - nav.mapZoom) >= 0.5) {
        updateNav({ mapZoom: Math.round(nextZoom) });
      }
    },
    [compact, nav.mapZoom, updateNav]
  );

  const fallbackMap = (
    <SyncOsmMap compact={compact} onMapClick={onMapClick} onRouteError={onRouteError} />
  );

  if (
    quotaExceeded ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE ||
    loadingStatus === APILoadingStatus.FAILED
  ) {
    return fallbackMap;
  }

  const originLat = nav.gpsCoords?.lat ?? nav.mapCenter.lat;
  const originLng = nav.gpsCoords?.lon ?? nav.mapCenter.lng;
  const tilt = settings.mapView === '3d' ? 45 : 0;
  const canRenderMarkers = loadingStatus === APILoadingStatus.LOADED && !quotaExceeded;

  return (
    <GoogleMapErrorBoundary fallback={fallbackMap}>
      <div
        className="relative w-full h-full"
        onClick={compact && onMapClick ? onMapClick : undefined}
      >
        <GoogleMap
          mapId="DEMO_MAP_ID"
          colorScheme={isDark ? 'DARK' : 'LIGHT'}
          defaultCenter={{ lat: originLat, lng: originLng }}
          defaultZoom={compact ? Math.max(12, nav.mapZoom - 1) : nav.mapZoom}
          gestureHandling={compact ? 'none' : 'greedy'}
          disableDefaultUI
          clickableIcons={!compact}
          onDragstart={() => setHasDragged(true)}
          onCameraChanged={handleCameraChanged}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Sync camera zoom/tilt/recenter when not actively dragging */}
          {!hasDragged && (
            <MapCameraSync
              centerLat={originLat}
              centerLng={originLng}
              zoom={compact ? Math.max(12, nav.mapZoom - 1) : nav.mapZoom}
              tilt={tilt}
            />
          )}

          {/* Vehicle GPS Marker */}
          {canRenderMarkers && (
            <AdvancedMarker position={{ lat: originLat, lng: originLng }} title="Vehicle Position">
              <div className="relative flex items-center justify-center w-9 h-9">
                <span
                  className="absolute inset-0 rounded-full opacity-30"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                />
                <span
                  className="relative flex items-center justify-center w-5 h-5 rounded-full border-2 border-white shadow-md"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </span>
              </div>
            </AdvancedMarker>
          )}

          {/* Active Destination Marker & Live Route Polyline */}
          {canRenderMarkers && nav.activeMapDestination && (
            <>
              <AdvancedMarker
                position={{
                  lat: nav.activeMapDestination.lat,
                  lng: nav.activeMapDestination.lng,
                }}
                title={nav.activeMapDestination.name}
              >
                <div className="flex flex-col items-center">
                  <div className="px-2 py-0.5 mb-1 rounded-md bg-black/85 text-white text-xs font-semibold shadow-md whitespace-nowrap max-w-[160px] truncate border border-white/20">
                    {nav.activeMapDestination.name}
                  </div>
                  <div className="w-4 h-4 rounded-full bg-red-600 border-2 border-white shadow-lg" />
                </div>
              </AdvancedMarker>

              <LiveRouteOverlay
                originLat={originLat}
                originLng={originLng}
                compact={compact}
                destLat={nav.activeMapDestination.lat}
                destLng={nav.activeMapDestination.lng}
                onSummary={setRouteSummary}
                onError={onRouteError}
              />
            </>
          )}
        </GoogleMap>
      </div>
    </GoogleMapErrorBoundary>
  );
};

export const SyncGoogleMap: React.FC<SyncGoogleMapProps> = ({
  compact = false,
  onMapClick,
  onRouteError,
}) => {
  const [quotaExceeded, setQuotaExceeded] = useState<boolean>(() => isGmpQuotaExceeded());

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  if (!GOOGLE_MAPS_API_KEY || quotaExceeded) {
    return <SyncOsmMap compact={compact} onMapClick={onMapClick} onRouteError={onRouteError} />;
  }

  return (
    <SyncGoogleMapInner
      compact={compact}
      onMapClick={onMapClick}
      onRouteError={onRouteError}
      quotaExceeded={quotaExceeded}
    />
  );
};
