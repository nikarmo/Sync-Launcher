import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLauncher, useNav } from '../context/LauncherContext';
import { useTrackedRoute } from '../hooks/useTrackedRoute';
import { haversineMeters } from '../lib/geo';
import { createOfflineTileLayer } from '../lib/tileCache';
import { createVectorNightLayer } from '../lib/vectorNightLayer';
import { createTrackedRoute, TrackedRoute } from '../lib/routeProgress';

interface SyncOsmMapProps {
  compact?: boolean;
  onMapClick?: () => void;
  onRouteError?: (msg: string | null) => void;
}

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

const VECTOR_ATTRIBUTION = `<a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> &copy; OpenMapTiles ${ATTRIBUTION}`;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createVehicleIcon(): L.DivIcon {
  return L.divIcon({
    className: 'sync-osm-vehicle-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `
      <div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:var(--sync-accent,#105dab);opacity:0.28;"></span>
        <span style="position:relative;width:20px;height:20px;border-radius:9999px;background:var(--sync-accent,#105dab);border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;">
          <span style="width:6px;height:6px;border-radius:9999px;background:#ffffff;"></span>
        </span>
      </div>
    `,
  });
}

function createDestinationIcon(name: string): L.DivIcon {
  const safeName = escapeHtml(name);
  return L.divIcon({
    className: 'sync-osm-dest-icon',
    iconSize: [160, 44],
    iconAnchor: [80, 38],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;pointer-events:none;">
        <div style="padding:2px 8px;margin-bottom:4px;border-radius:6px;background:rgba(10,14,22,0.88);color:#ffffff;font-size:11px;font-weight:700;max-width:156px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:1px solid rgba(255,255,255,0.22);box-shadow:0 2px 6px rgba(0,0,0,0.4);">
          ${safeName}
        </div>
        <div style="width:16px;height:16px;border-radius:9999px;background:#dc2626;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>
      </div>
    `,
  });
}

export const SyncOsmMap: React.FC<SyncOsmMapProps> = ({
  compact = false,
  onMapClick,
  onRouteError,
}) => {
  const { isDark, settings, lang, updateNav, setRouteSummary } = useLauncher();
  const { nav } = useNav();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const routeCasingRef = useRef<L.Polyline | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const [hasDragged, setHasDragged] = useState(false);

  const updateNavRef = useRef(updateNav);
  const onRouteErrorRef = useRef(onRouteError);
  const navZoomRef = useRef(nav.mapZoom);

  useEffect(() => {
    updateNavRef.current = updateNav;
    onRouteErrorRef.current = onRouteError;
    navZoomRef.current = nav.mapZoom;
  });

  const originLat = nav.gpsCoords?.lat ?? nav.mapCenter.lat;
  const originLng = nav.gpsCoords?.lon ?? nav.mapCenter.lng;
  const destId = nav.activeMapDestination?.id ?? null;
  const destName = nav.activeMapDestination?.name ?? null;
  const destLat = nav.activeMapDestination?.lat ?? null;
  const destLng = nav.activeMapDestination?.lng ?? null;

  const destKey = destId === null ? null : `${destId}:${destLat},${destLng}`;
  const { origin: routeOrigin, setRoute } = useTrackedRoute(
    { lat: originLat, lng: originLng },
    destKey,
    setRouteSummary
  );
  const shownRouteRef = useRef<{ destKey: string | null; route: TrackedRoute } | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialZoom = compact ? Math.max(11, navZoomRef.current - 1) : navZoomRef.current;

    const map = L.map(container, {
      center: [originLat, originLng],
      zoom: initialZoom,
      zoomControl: false,
      attributionControl: false,
      dragging: !compact,
      scrollWheelZoom: !compact,
      doubleClickZoom: !compact,
      touchZoom: !compact,
      boxZoom: false,
      keyboard: !compact,
    });

    L.control
      .attribution({ prefix: false, position: compact ? 'bottomleft' : 'bottomright' })
      .addTo(map);

    const vehicleMarker = L.marker([originLat, originLng], {
      icon: createVehicleIcon(),
      interactive: false,
      zIndexOffset: 500,
    }).addTo(map);

    if (!compact) {
      map.on('dragstart', () => setHasDragged(true));
      map.on('zoomend', () => {
        const z = map.getZoom();
        if (Math.abs(z - navZoomRef.current) >= 0.5) {
          updateNavRef.current({ mapZoom: Math.round(z) });
        }
      });
    }

    mapRef.current = map;
    vehicleMarkerRef.current = vehicleMarker;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      vehicleMarkerRef.current = null;
      destMarkerRef.current = null;
      routeCasingRef.current = null;
      routeLineRef.current = null;
      shownRouteRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  const vectorLook = isDark && settings.nightMap !== 'dimmed' ? settings.nightMap : null;
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let disposed = false;
    let layer: L.Layer | null = null;
    const tryAgain = () => setRetry((n) => n + 1);

    const showTiles = () => {
      layer = createOfflineTileLayer(TILE_URL, {
        attribution: ATTRIBUTION,
        maxZoom: 19,
        night: isDark,
      }).addTo(map);
    };
    if (vectorLook) {
      createVectorNightLayer(vectorLook, lang, VECTOR_ATTRIBUTION)
        .then((vector) => {
          if (!disposed) layer = vector.addTo(map);
        })
        .catch(() => {
          if (disposed) return;
          showTiles();
          // The car's connection often comes up only after the launcher
          window.addEventListener('online', tryAgain, { once: true });
        });
    } else {
      showTiles();
    }

    return () => {
      disposed = true;
      window.removeEventListener('online', tryAgain);
      layer?.remove();
    };
  }, [isDark, vectorLook, lang, compact, retry]);

  // Update vehicle GPS marker & camera center
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    vehicleMarkerRef.current?.setLatLng([originLat, originLng]);

    if (!hasDragged && destLat == null) {
      map.setView([originLat, originLng], map.getZoom(), { animate: true });
    }
  }, [originLat, originLng, hasDragged, destLat]);

  // Sync external zoom controls (+/-)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const targetZoom = compact ? Math.max(11, nav.mapZoom - 1) : nav.mapZoom;
    if (Math.abs(map.getZoom() - targetZoom) >= 0.5) {
      map.setZoom(targetZoom);
    }
  }, [nav.mapZoom, compact]);

  // Update destination marker & compute OSRM driving route
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const clearRouteLayers = () => {
      if (routeCasingRef.current) {
        map.removeLayer(routeCasingRef.current);
        routeCasingRef.current = null;
      }
      if (routeLineRef.current) {
        map.removeLayer(routeLineRef.current);
        routeLineRef.current = null;
      }
    };

    if (destLat == null || destLng == null || !destName) {
      if (destMarkerRef.current) {
        map.removeLayer(destMarkerRef.current);
        destMarkerRef.current = null;
      }
      clearRouteLayers();
      shownRouteRef.current = null;
      return;
    }

    if (destMarkerRef.current) {
      destMarkerRef.current.setLatLng([destLat, destLng]);
      destMarkerRef.current.setIcon(createDestinationIcon(destName));
    } else {
      destMarkerRef.current = L.marker([destLat, destLng], {
        icon: createDestinationIcon(destName),
        interactive: false,
        zIndexOffset: 600,
      }).addTo(map);
    }

    const controller = new AbortController();
    let cancelled = false;
    onRouteErrorRef.current?.(null);

    const showRoute = (route: TrackedRoute) => {
      const coords = route.points;
      const isNewDestination = shownRouteRef.current?.destKey !== destKey;
      shownRouteRef.current = { destKey, route };
      setRoute(route);
      clearRouteLayers();
      if (!mapRef.current || coords.length < 2) return;

      routeCasingRef.current = L.polyline(coords, {
        color: '#1e3a8a',
        weight: 9,
        opacity: 0.72,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(mapRef.current);

      routeLineRef.current = L.polyline(coords, {
        color: '#38bdf8',
        weight: 5,
        opacity: 0.96,
        lineJoin: 'round',
        lineCap: 'round',
      }).addTo(mapRef.current);

      // Frame the whole route once; a reroute must not undo the driver's zoom
      if (!isNewDestination) return;
      const bounds = L.latLngBounds(coords);
      mapRef.current.fitBounds(bounds, {
        padding: compact ? [28, 28] : [56, 56],
        maxZoom: 16,
      });
    };

    const url = `https://router.project-osrm.org/route/v1/driving/${routeOrigin.lng.toFixed(5)},${routeOrigin.lat.toFixed(5)};${destLng.toFixed(5)},${destLat.toFixed(5)}?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
        return res.json();
      })
      .then((data: { routes?: Array<{ distance?: number; duration?: number; geometry?: { coordinates?: [number, number][] } }> }) => {
        if (cancelled) return;
        const primary = data?.routes?.[0];
        const geoCoords = primary?.geometry?.coordinates;
        if (!primary || !Array.isArray(geoCoords) || geoCoords.length < 2) {
          throw new Error('No OSRM route');
        }
        const latLngs: [number, number][] = geoCoords.map(([lon, lat]) => [lat, lon]);
        showRoute(
          createTrackedRoute(
            latLngs,
            primary.distance ??
              haversineMeters(routeOrigin.lat, routeOrigin.lng, destLat, destLng),
            (primary.duration ?? 0) * 1000
          )
        );
      })
      .catch((err: unknown) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return;
        // Rerouting failed (e.g. no signal): keep the route we already have
        const shown = shownRouteRef.current;
        if (shown && shown.destKey === destKey && !shown.route.isEstimate) {
          setRoute(shown.route);
          return;
        }
        // Fallback direct line & estimated road distance if OSRM server is temporarily busy
        const straightDist = haversineMeters(
          routeOrigin.lat,
          routeOrigin.lng,
          destLat,
          destLng
        );
        const estRoadDist = straightDist * 1.25;
        const estDurationMs = (estRoadDist / 13.5) * 1000;
        showRoute(
          createTrackedRoute(
            [
              [routeOrigin.lat, routeOrigin.lng],
              [destLat, destLng],
            ],
            estRoadDist,
            estDurationMs,
            true
          )
        );
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [routeOrigin, setRoute, destKey, destName, destLat, destLng, compact]);

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${compact ? 'cursor-pointer' : ''}`}
      onClick={compact && onMapClick ? onMapClick : undefined}
      style={{ backgroundColor: isDark ? '#0b0e14' : '#e6eef5' }}
    >
      <div ref={containerRef} className="w-full h-full z-0" />
    </div>
  );
};
