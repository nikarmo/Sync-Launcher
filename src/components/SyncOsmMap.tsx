import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLauncher, useNav } from '../context/LauncherContext';
import { ShownRoute, useOsmRoute } from '../hooks/useOsmRoute';
import type { LatLng } from '../lib/geo';
import { takeRouteOverview } from '../lib/routeOverview';
import { destinationHtml } from '../lib/mapMarkers';
import { createOfflineTileLayer } from '../lib/tileCache';
import { loadVectorMap, VectorMap, vectorLookFor } from '../lib/vectorMapStyle';
import { SyncVectorMap } from './SyncVectorMap';

interface SyncOsmMapProps {
  compact?: boolean;
  /** A new number brings the map back to the car. */
  recenterKey?: number;
  onMapClick?: () => void;
  onRouteError?: (msg: string | null) => void;
}

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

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
  return L.divIcon({
    className: 'sync-osm-dest-icon',
    iconSize: [160, 44],
    iconAnchor: [80, 38],
    html: destinationHtml(name),
  });
}

interface SyncTileMapProps {
  position: LatLng;
  shown: ShownRoute | null;
  compact: boolean;
  recenterKey: number;
}

/** Flat map made of ready pictures; those seen before also work without internet. */
const SyncTileMap: React.FC<SyncTileMapProps> = ({
  position: { lat, lng },
  shown,
  compact,
  recenterKey,
}) => {
  const { isDark, updateNav } = useLauncher();
  const { nav } = useNav();
  const destination = nav.activeMapDestination;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const vehicleMarkerRef = useRef<L.Marker | null>(null);

  const [hasDragged, setHasDragged] = useState(false);

  const updateNavRef = useRef(updateNav);
  const navZoomRef = useRef(nav.mapZoom);
  useEffect(() => {
    updateNavRef.current = updateNav;
    navZoomRef.current = nav.mapZoom;
  });

  // Initialize Leaflet map once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const initialZoom = compact ? Math.max(11, navZoomRef.current - 1) : navZoomRef.current;

    const map = L.map(container, {
      center: [lat, lng],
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

    const vehicleMarker = L.marker([lat, lng], {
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
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const layer = createOfflineTileLayer(TILE_URL, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
      night: isDark,
    }).addTo(map);
    return () => {
      layer.remove();
    };
  }, [isDark, compact]);

  // Update vehicle GPS marker & camera center
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    vehicleMarkerRef.current?.setLatLng([lat, lng]);

    if (!hasDragged && (compact || !destination)) {
      map.setView([lat, lng], map.getZoom(), { animate: true });
    }
  }, [lat, lng, hasDragged, destination, compact]);

  // Sync external zoom controls (+/-)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const targetZoom = compact ? Math.max(11, nav.mapZoom - 1) : nav.mapZoom;
    if (Math.abs(map.getZoom() - targetZoom) >= 0.5) {
      map.setZoom(targetZoom);
    }
  }, [nav.mapZoom, compact]);

  const firstRecenterKey = useRef(recenterKey);
  useEffect(() => {
    if (recenterKey === firstRecenterKey.current) return;
    setHasDragged(false);
    mapRef.current?.setView([lat, lng], undefined, { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recenterKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !destination) return;
    const marker = L.marker([destination.lat, destination.lng], {
      icon: createDestinationIcon(destination.name),
      interactive: false,
      zIndexOffset: 600,
    }).addTo(map);
    return () => {
      marker.remove();
    };
  }, [destination, compact]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !shown) return;
    const { points } = shown.route;
    const lines = [
      L.polyline(points, { color: '#1e3a8a', weight: 9, opacity: 0.72 }),
      L.polyline(points, { color: '#38bdf8', weight: 5, opacity: 0.96 }),
    ].map((line) => line.addTo(map));

    // Frame the whole route once; a reroute must not undo the driver's zoom.
    // The small map on the Home screen always stays with the car.
    if (!compact && takeRouteOverview(shown.destKey)) {
      map.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 16 });
    }
    return () => lines.forEach((line) => line.remove());
  }, [shown, compact]);

  return <div ref={containerRef} className="w-full h-full z-0" />;
};

/** OpenStreetMap: turning and tilting where the device and the connection allow it, else flat. */
export const SyncOsmMap: React.FC<SyncOsmMapProps> = ({
  compact = false,
  recenterKey = 0,
  onMapClick,
  onRouteError,
}) => {
  const { isDark, settings, lang, setRouteSummary } = useLauncher();
  const { nav } = useNav();
  const position: LatLng = nav.gpsCoords
    ? { lat: nav.gpsCoords.lat, lng: nav.gpsCoords.lon }
    : nav.mapCenter;
  const shown = useOsmRoute(position, nav.activeMapDestination, setRouteSummary, onRouteError);

  const look = vectorLookFor(isDark, settings);
  const wanted = look && `${look}|${lang}`;
  const [vector, setVector] = useState<{ for: string; map: VectorMap | null } | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!look || !wanted) return;
    let disposed = false;
    const tryAgain = () => setRetry((n) => n + 1);
    loadVectorMap(look, lang)
      .then((map) => {
        if (!disposed) setVector({ for: wanted, map });
      })
      .catch(() => {
        if (disposed) return;
        setVector({ for: wanted, map: null });
        // The car's connection often comes up only after the launcher
        window.addEventListener('online', tryAgain, { once: true });
      });
    return () => {
      disposed = true;
      window.removeEventListener('online', tryAgain);
    };
  }, [look, lang, wanted, retry]);

  // Until the new colours are there the same map stays in the old ones
  const loaded = vector?.for === wanted || vector?.map?.lang === lang ? vector : null;
  const shared = { position, shown, compact, recenterKey };

  return (
    <div
      className={`relative w-full h-full overflow-hidden ${compact ? 'cursor-pointer' : ''}`}
      onClick={compact && onMapClick ? onMapClick : undefined}
      style={{ backgroundColor: isDark ? '#0b0e14' : '#e6eef5' }}
    >
      {wanted && loaded?.map && (
        <>
          <SyncVectorMap key={lang} map={loaded.map} {...shared} />
          <div
            className={`leaflet-control-attribution absolute bottom-0 z-[1] ${compact ? 'left-0' : 'right-0'}`}
          >
            <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">
              OpenFreeMap
            </a>{' '}
            © OpenMapTiles ©{' '}
            <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
              OpenStreetMap
            </a>
          </div>
        </>
      )}
      {(!wanted || (loaded && !loaded.map)) && <SyncTileMap {...shared} />}
    </div>
  );
};
