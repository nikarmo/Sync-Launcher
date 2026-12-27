import React, { useEffect, useRef, useState } from 'react';
import type { GeoJSONSource, Map as GlMap, Marker } from 'maplibre-gl';
import { useLauncher, useNav } from '../context/LauncherContext';
import { ShownRoute } from '../hooks/useOsmRoute';
import { haversineMeters } from '../lib/geo';
import { drawCarArrow } from '../lib/carArrow';
import {
  carCamera,
  CarPlace,
  carSize,
  MapCamera,
  mixAngle,
  mixCamera,
  steadyCar,
  toMapZoom,
} from '../lib/mapCamera';
import { takeRouteOverview } from '../lib/routeOverview';
import { destinationHtml } from '../lib/mapMarkers';
import { BUILDINGS_3D, paintChanges, VectorMap } from '../lib/vectorMapStyle';

/** GPS fixes come about once a second; the car glides from one to the next. */
const USUAL_FIX_MS = 1000;
const LONGEST_FIX_MS = 2500;
/** A bit longer than the wait for the next fix, or the car would stop before each one. */
const GLIDE_OVERLAP = 1.25;
/** The first fix can be in another town; gliding there would load every map on the way. */
const FAR_M = 2000;
const VIEW_CHANGE_MS = 500;
/** Head units are slow, and 30 pictures a second already look smooth. */
const FRAME_MS = 32;
/** A driver who looked around the map gets the car back by itself. */
const FOLLOW_AGAIN_MS = 10_000;

/** MapLibre's whole world at zoom 0, in pixels */
const WORLD_PX = 512;

/** The zoom at one place: on a tilted map everything farther away is smaller. */
function zoomAt(map: GlMap, { lat, lng }: CarPlace): number {
  const share = 1e-5; // of the world, to the right on the screen, where the distance stays the same
  const bearing = (map.getBearing() * Math.PI) / 180;
  const here = map.project([lng, lat]);
  const right = map.project([
    lng + 360 * share * Math.cos(bearing),
    lat - 360 * share * Math.sin(bearing) * Math.cos((lat * Math.PI) / 180),
  ]);
  return Math.log2(Math.hypot(right.x - here.x, right.y - here.y) / (share * WORLD_PX));
}

const ROUTE = 'route';

const CAR_SVG =
  '<svg viewBox="-42 -42 84 84" style="display:block;overflow:visible;width:5.25rem;height:5.25rem"></svg>';

/** Keeps the route clear of the destination panel, the map buttons and the bar at the bottom. */
function routeMargins(width: number, height: number) {
  // Next to an app window the panel takes the whole width
  if (width < 600) return { top: height * 0.45, bottom: 70, left: 28, right: 28 };
  return { top: 56, bottom: 80, left: width * 0.4, right: width * 0.2 };
}

interface SyncVectorMapProps {
  map: VectorMap;
  position: { lat: number; lng: number };
  shown: ShownRoute | null;
  compact: boolean;
  recenterKey: number;
}

/** Map that turns with the car and tilts, drawn by the graphics chip. */
export const SyncVectorMap: React.FC<SyncVectorMapProps> = ({
  map: { gl, style, lang },
  position: { lat, lng },
  shown,
  compact,
  recenterKey,
}) => {
  const { isDark, settings, updateNav } = useLauncher();
  const { nav } = useNav();
  const view = settings.mapView;
  const mapZoom = compact ? Math.max(11, nav.mapZoom - 1) : nav.mapZoom;
  const { headingDeg } = nav;
  const isMoving = nav.speedMph > 0;
  const destination = nav.activeMapDestination;

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GlMap | null>(null);
  const styleRef = useRef(style);
  const carMarkerRef = useRef<Marker | null>(null);
  const [ready, setReady] = useState(false);

  const targetRef = useRef<CarPlace>({ lat, lng, headingDeg });
  targetRef.current = steadyCar(targetRef.current, { lat, lng, headingDeg }, isMoving);
  const target = targetRef.current;
  const { carArrow } = settings;
  const latestRef = useRef({ target, view, mapZoom, isMoving, carArrow });
  latestRef.current = { target, view, mapZoom, isMoving, carArrow };
  /** What is on the screen now, somewhere between two GPS fixes */
  const carRef = useRef(target);
  const cameraRef = useRef<MapCamera>(carCamera(target, view, mapZoom));
  const frameRef = useRef(0);
  /** When the driver took over the map; null while it follows the car */
  const lookingSinceRef = useRef<number | null>(null);
  const lastFixRef = useRef(0);
  const updateNavRef = useRef(updateNav);
  updateNavRef.current = updateNav;

  const applyCamera = (camera: MapCamera) => {
    cameraRef.current = camera;
    const map = mapRef.current;
    if (!map) return;
    map.jumpTo({
      center: [camera.lng, camera.lat],
      bearing: camera.bearing,
      pitch: camera.pitch,
      zoom: camera.zoom,
      padding: {
        top: map.getContainer().clientHeight * camera.lookAhead,
        bottom: 0,
        left: 0,
        right: 0,
      },
    });
  };

  /** The arrow is seen from the same side as the map, also while the driver looks around. */
  const drawCar = () => {
    const map = mapRef.current;
    const svg = carMarkerRef.current?.getElement().querySelector('svg');
    if (!map || !svg) return;
    const turn = Math.round(carRef.current.headingDeg - map.getBearing());
    const pitch = Math.round(map.getPitch());
    const { carArrow: look, view: currentView } = latestRef.current;
    const size = carSize(zoomAt(map, carRef.current), currentView).toFixed(2);
    if (svg.dataset.size !== size) {
      svg.dataset.size = size;
      svg.style.transform = `scale(${size})`;
    }
    const drawing = `${look}|${turn}|${pitch}`;
    if (svg.dataset.drawing === drawing) return;
    svg.dataset.drawing = drawing;
    drawCarArrow(svg, turn, pitch, look);
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(drawCar, [carArrow]);

  const showCar = (car: CarPlace) => {
    carRef.current = car;
    carMarkerRef.current?.setLngLat([car.lng, car.lat]);
  };

  /** Moves the car, and the map with it unless the driver is looking around. */
  const glide = (duration: number) => {
    cancelAnimationFrame(frameRef.current);
    const { target: car, view: toView, mapZoom: toZoom } = latestRef.current;
    const fromCar = carRef.current;
    const fromCamera = cameraRef.current;
    const toCamera = carCamera(car, toView, toZoom);
    const start = performance.now();
    let drawnAt = -Infinity;
    const step = (now: number) => {
      const share = Math.min(1, Math.max(0, now - start) / duration);
      if (share === 1 || now - drawnAt >= FRAME_MS) {
        drawnAt = now;
        showCar({
          lat: fromCar.lat + (car.lat - fromCar.lat) * share,
          lng: fromCar.lng + (car.lng - fromCar.lng) * share,
          headingDeg: mixAngle(fromCar.headingDeg, car.headingDeg, share),
        });
        if (lookingSinceRef.current === null) applyCamera(mixCamera(fromCamera, toCamera, share));
        drawCar();
      }
      if (share < 1) frameRef.current = requestAnimationFrame(step);
    };
    frameRef.current = requestAnimationFrame(step);
  };

  /** The map may have been moved by hand, so following starts from where it is. */
  const followAgain = () => {
    const map = mapRef.current;
    if (!map || lookingSinceRef.current === null) return;
    lookingSinceRef.current = null;
    const { lng: centerLng, lat: centerLat } = map.getCenter();
    cameraRef.current = {
      lng: centerLng,
      lat: centerLat,
      bearing: map.getBearing(),
      pitch: map.getPitch(),
      zoom: map.getZoom(),
      lookAhead: (map.getPadding().top ?? 0) / Math.max(1, map.getContainer().clientHeight),
    };
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    styleRef.current = style;
    const map = new gl.Map({
      container,
      style,
      interactive: !compact,
      attributionControl: false,
      // Two fingers turn the map; the view button decides about tilting
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      // The page itself may be enlarged, see the viewport in index.html
      pixelRatio: Math.min(window.devicePixelRatio * (window.visualViewport?.scale ?? 1), 2),
      refreshExpiredTiles: false,
    });
    mapRef.current = map;
    carRef.current = latestRef.current.target;
    applyCamera(carCamera(carRef.current, latestRef.current.view, latestRef.current.mapZoom));

    const carElement = document.createElement('div');
    carElement.innerHTML = CAR_SVG;
    carMarkerRef.current = new gl.Marker({
      element: carElement,
      // Rounding to whole pixels makes the arrow tremble when the middle of the map is half a pixel
      subpixelPositioning: true,
    })
      .setLngLat([carRef.current.lng, carRef.current.lat])
      .addTo(map);
    drawCar();
    map.on('move', drawCar);

    // Only gestures carry the original event; our own camera moves do not
    map.on('movestart', (e) => {
      if (e.originalEvent) lookingSinceRef.current = performance.now();
    });
    map.on('moveend', (e) => {
      if (lookingSinceRef.current === null || !e.originalEvent) return;
      lookingSinceRef.current = performance.now();
      updateNavRef.current({ mapZoom: toMapZoom(map.getZoom(), latestRef.current.view) });
    });
    map.on('resize', () => {
      if (lookingSinceRef.current === null) applyCamera(cameraRef.current);
    });
    map.on('load', () => setReady(true));

    return () => {
      cancelAnimationFrame(frameRef.current);
      map.remove();
      mapRef.current = null;
      carMarkerRef.current = null;
      lookingSinceRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, lang, compact]);

  // Only new colours: a new map would stay empty for a moment, and in a tunnel without a connection
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || styleRef.current === style) return;
    for (const { layer, name, value } of paintChanges(styleRef.current, style)) {
      map.setPaintProperty(layer, name as never, value as never);
    }
    styleRef.current = style;
  }, [ready, style]);

  useEffect(() => {
    const since = lookingSinceRef.current;
    if (since !== null && isMoving && performance.now() - since > FOLLOW_AGAIN_MS) followAgain();
    const now = performance.now();
    const sinceLast = now - lastFixRef.current;
    lastFixRef.current = now;
    // After standing still the last fix is old and says nothing about the next one
    const wait = sinceLast > LONGEST_FIX_MS ? USUAL_FIX_MS : Math.max(USUAL_FIX_MS, sinceLast);
    const { lat: fromLat, lng: fromLng } = carRef.current;
    const isFar = haversineMeters(fromLat, fromLng, target.lat, target.lng) > FAR_M;
    glide(isFar ? 1 : wait * GLIDE_OVERLAP);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  useEffect(() => {
    // The driver's own zoom arrives here as well and must not move the map
    const map = mapRef.current;
    const alreadyThere = map && toMapZoom(map.getZoom(), view) === mapZoom;
    if (lookingSinceRef.current !== null && alreadyThere) return;
    if (lookingSinceRef.current !== null && map) {
      map.easeTo({ zoom: carCamera(target, view, mapZoom).zoom, duration: 250 });
      return;
    }
    glide(VIEW_CHANGE_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapZoom]);

  useEffect(() => {
    followAgain();
    glide(VIEW_CHANGE_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, recenterKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setLayoutProperty(BUILDINGS_3D, 'visibility', view === '3d' ? 'visible' : 'none');
  }, [ready, view]);

  // Destination
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !destination) return;
    const element = document.createElement('div');
    element.innerHTML = destinationHtml(destination.name);
    const marker = new gl.Marker({
      element,
      anchor: 'bottom',
      offset: [0, 8],
      subpixelPositioning: true,
    })
      .setLngLat([destination.lng, destination.lat])
      .addTo(map);
    return () => {
      marker.remove();
    };
  }, [gl, lang, compact, destination]);

  // Route
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const points = (shown?.route.points ?? []).map(([pLat, pLng]) => [pLng, pLat]);
    const data: GeoJSON.Feature = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: points },
    };
    const source = map.getSource<GeoJSONSource>(ROUTE);
    const casing = { 'line-color': isDark ? '#1e3a8a' : '#0c3f8f', 'line-width': 11 };
    const line = { 'line-color': isDark ? '#38bdf8' : '#2b8cf0', 'line-width': 6 };
    if (source) {
      source.setData(data);
      map.setPaintProperty('route-casing', 'line-color', casing['line-color']);
      map.setPaintProperty('route-line', 'line-color', line['line-color']);
    } else {
      map.addSource(ROUTE, { type: 'geojson', data });
      const firstLabel = map.getStyle().layers.find((l) => l.id.startsWith('highway_name'))?.id;
      const layout = { 'line-join': 'round', 'line-cap': 'round' } as const;
      map.addLayer({ id: 'route-casing', type: 'line', source: ROUTE, layout, paint: casing }, firstLabel);
      map.addLayer({ id: 'route-line', type: 'line', source: ROUTE, layout, paint: line }, firstLabel);
    }

    // The whole route is shown once, while the car stands; on the road the car matters more.
    // The small map on the Home screen always stays with the car.
    if (!shown || compact || !takeRouteOverview(shown.destKey)) return;
    if (latestRef.current.isMoving) return;
    const bounds = new gl.LngLatBounds();
    points.forEach((p) => bounds.extend(p as [number, number]));
    const { clientWidth: width, clientHeight: height } = map.getContainer();
    lookingSinceRef.current = performance.now();
    map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
    map.fitBounds(bounds, { padding: routeMargins(width, height), maxZoom: 15, pitch: 0, bearing: 0, duration: 600 });
  }, [gl, ready, shown, compact, isDark]);

  return <div ref={containerRef} className="w-full h-full" />;
};
