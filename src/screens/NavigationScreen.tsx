import React, { useEffect, useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
  Briefcase,
  Check,
  ChevronDown,
  ArrowLeftRight,
  Compass,
  CornerUpRight,
  Crosshair,
  Home,
  Layers,
  LayoutGrid,
  Loader2,
  MapPin,
  Maximize2,
  Minus,
  PictureInPicture2,
  Plus,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useLauncher, useClock, useNav } from '../context/LauncherContext';
import { GOOGLE_MAPS_API_KEY } from '../lib/mapsKey';
import { vectorLookFor } from '../lib/vectorMapStyle';
import { SyncMapView } from '../components/SyncMapView';
import { NavHandoffButtons } from '../components/NavHandoffButtons';
import { AppShortcutIcon } from '../components/AppShortcutIcon';
import { AppWindowNotice } from '../components/AppWindowNotice';
import { FavoriteAppsPopup } from '../components/FavoriteAppsPopup';
import { SpeedLimitSign } from '../components/SpeedLimitSign';
import { TurnIcon } from '../components/TurnIcon';
import { RecentPlacesList } from '../components/RecentPlaces';
import { useRouteGuide } from '../context/RouteGuideContext';
import { shownTurn, shownTurnDistance } from '../i18n/turnTexts';
import { isNavigationApp } from '../data/appCatalog';
import { findOpenAppWindow, takeNextApp } from '../lib/openAppWindow';
import { openAppInWindow, openVoiceSettings, speak } from '../utils/androidBridge';
import { isOverSpeedLimit } from '../services/speedLimit';
import { useAppWindow } from '../hooks/useAppWindow';
import { useSplitForAppWindow } from '../hooks/useSplitForAppWindow';
import { useAutocompleteSuggestions } from '../hooks/useAutocompleteSuggestions';
import { useOsmSearch } from '../hooks/useOsmSearch';
import { MapDestination } from '../types/launcher';
import {
  buildGoogleMapsUrl,
  buildWazeUrl,
  buildYanosikUrl,
  isGmpQuotaError,
  isGmpQuotaExceeded,
  notifyGmpQuotaExceeded,
} from '../utils/navHandoff';

interface PlacesSearchDrawerProps {
  query: string;
  onQueryChange: (val: string) => void;
  onClose: () => void;
  biasLat: number;
  biasLng: number;
  assignSlot: 'home' | 'work' | null;
  onAssignComplete: () => void;
}

const PlacesSearchDrawer: React.FC<PlacesSearchDrawerProps> = ({
  query,
  onQueryChange,
  onClose,
  biasLat,
  biasLng,
  assignSlot,
  onAssignComplete,
}) => {
  const placesLib = useMapsLibrary('places');
  const { settings, setMapDestination, saveQuickPlace, t } = useLauncher();
  const [hasRecentPlaces] = useState(settings.recentPlaces.length > 0);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);

  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(
    query,
    biasLat,
    biasLng
  );

  const handleSaveCurrentGpsToSlot = () => {
    if (!assignSlot) return;
    const label = assignSlot === 'home' ? t.nav.homePlace : t.nav.workPlace;
    saveQuickPlace(assignSlot, {
      id: `gps-${assignSlot}-${Date.now()}`,
      name: label,
      address: `${biasLat.toFixed(4)}, ${biasLng.toFixed(4)}`,
      lat: biasLat,
      lng: biasLng,
    });
    onAssignComplete();
    onClose();
  };

  const handleSelectPlace = (dest: MapDestination) => {
    if (assignSlot) {
      saveQuickPlace(assignSlot, dest);
      onAssignComplete();
    }
    setMapDestination(dest);
    onQueryChange('');
    onClose();
  };

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      const pred = suggestion.placePrediction;
      const key = pred.placeId || pred.text.text;
      setSelectingId(key);
      setDetailError(null);

      try {
        const place = pred.toPlace();
        await place.fetchFields({
          fields: ['displayName', 'formattedAddress', 'location'],
        });

        const loc = place.location;
        if (!loc) {
          setDetailError(t.nav.noCoordinatesErr);
          setSelectingId(null);
          return;
        }

        const lat = typeof loc.lat === 'function' ? loc.lat() : Number(loc.lat);
        const lng = typeof loc.lng === 'function' ? loc.lng() : Number(loc.lng);

        const dest = {
          id: place.id || key,
          name: place.displayName || pred.mainText?.text || pred.text.text,
          address: place.formattedAddress || pred.secondaryText?.text || '',
          lat,
          lng,
        };

        if (assignSlot) {
          saveQuickPlace(assignSlot, dest);
          onAssignComplete();
        }
        setMapDestination(dest);

        resetSession();
        onQueryChange('');
        onClose();
      } catch (err: unknown) {
        if (isGmpQuotaError(err)) {
          notifyGmpQuotaExceeded();
        }
        console.error('Place detail fetch failed:', err);
        setDetailError(t.nav.placeDetailErr);
      } finally {
        setSelectingId(null);
      }
    },
    [
      placesLib,
      assignSlot,
      saveQuickPlace,
      onAssignComplete,
      setMapDestination,
      resetSession,
      onQueryChange,
      onClose,
      t,
    ]
  );

  return (
    <div
      className="rounded-xl border shadow-xl p-2.5 flex flex-col gap-2 max-h-[55vh] short:max-h-[calc(var(--content-h)-var(--drawer-top))] overflow-y-auto"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
      }}
    >
      {assignSlot && (
        <div
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs"
          style={{
            backgroundColor: 'var(--sync-accent-soft)',
            borderColor: 'var(--sync-accent)',
            color: 'var(--sync-ink)',
          }}
        >
          <span className="font-bold flex items-center gap-1.5">
            {assignSlot === 'home' ? (
              <Home className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
            ) : (
              <Briefcase className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
            )}
            <span>{assignSlot === 'home' ? t.nav.saveAsHome : t.nav.saveAsWork}</span>
          </span>
          <button
            type="button"
            onClick={handleSaveCurrentGpsToSlot}
            className="sync-press px-2 py-1 rounded-md text-xs font-bold text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--sync-accent)' }}
          >
            {t.nav.useCurrentGps}
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t.nav.searchPlaceholder}
          // With places to pick from, the keyboard would only cover them
          autoFocus={!hasRecentPlaces}
          className="flex-1 min-h-[42px] px-3 rounded-lg border text-sm focus:outline-none"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="sync-press flex items-center justify-center w-10 h-10 rounded-lg border shrink-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isLoading && (
        <div
          className="flex items-center gap-2 px-2 py-2 text-xs font-medium"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--sync-accent)' }} />
          <span>{t.nav.searchingPlaces}</span>
        </div>
      )}

      {(error || detailError) && (
        <div
          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <span className="truncate">{detailError || t.nav.searchUnavailable}</span>
          {error && (
            <button
              type="button"
              onClick={retry}
              className="font-bold underline shrink-0"
              style={{ color: 'var(--sync-accent)' }}
            >
              {t.common.retry}
            </button>
          )}
        </div>
      )}

      {!isLoading && query.trim().length < 2 && (
        <RecentPlacesList onSelect={handleSelectPlace} />
      )}

      {suggestions.length > 0 && (
        <div className="flex flex-col divide-y" style={{ borderColor: 'var(--sync-border)' }}>
          {suggestions.map((suggestion) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            const itemKey = pred.placeId || pred.text.text;
            const mainText = pred.mainText?.text || pred.text.text;
            const secondaryText = pred.secondaryText?.text || '';
            const busy = selectingId === itemKey;

            return (
              <button
                key={itemKey}
                type="button"
                disabled={busy}
                onClick={() => void handleSelectSuggestion(suggestion)}
                className="sync-press flex items-center gap-2.5 py-2.5 px-2 text-left hover:opacity-85 disabled:opacity-60"
              >
                <span
                  className="flex items-center justify-center w-8 h-8 rounded-lg text-white shrink-0"
                  style={{ backgroundColor: 'var(--sync-accent)' }}
                >
                  {busy ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MapPin className="w-4 h-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className="text-sm font-semibold truncate"
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    {mainText}
                  </div>
                  {secondaryText && (
                    <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                      {secondaryText}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const OsmSearchDrawer: React.FC<PlacesSearchDrawerProps> = ({
  query,
  onQueryChange,
  onClose,
  biasLat,
  biasLng,
  assignSlot,
  onAssignComplete,
}) => {
  const { settings, setMapDestination, saveQuickPlace, lang, t } = useLauncher();
  const [hasRecentPlaces] = useState(settings.recentPlaces.length > 0);
  const { results, isLoading, error, retry, clear } = useOsmSearch(query, biasLat, biasLng, lang);

  const handleSaveCurrentGpsToSlot = () => {
    if (!assignSlot) return;
    const label = assignSlot === 'home' ? t.nav.homePlace : t.nav.workPlace;
    saveQuickPlace(assignSlot, {
      id: `gps-${assignSlot}-${Date.now()}`,
      name: label,
      address: `${biasLat.toFixed(4)}, ${biasLng.toFixed(4)}`,
      lat: biasLat,
      lng: biasLng,
    });
    onAssignComplete();
    onClose();
  };

  const handleSelectResult = (dest: MapDestination) => {
    if (assignSlot) {
      saveQuickPlace(assignSlot, dest);
      onAssignComplete();
    }
    setMapDestination(dest);
    clear();
    onQueryChange('');
    onClose();
  };

  return (
    <div
      className="rounded-xl border shadow-xl p-2.5 flex flex-col gap-2 max-h-[55vh] short:max-h-[calc(var(--content-h)-var(--drawer-top))] overflow-y-auto"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
      }}
    >
      {assignSlot && (
        <div
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs"
          style={{
            backgroundColor: 'var(--sync-accent-soft)',
            borderColor: 'var(--sync-accent)',
            color: 'var(--sync-ink)',
          }}
        >
          <span className="font-bold flex items-center gap-1.5">
            {assignSlot === 'home' ? (
              <Home className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
            ) : (
              <Briefcase className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
            )}
            <span>{assignSlot === 'home' ? t.nav.saveAsHome : t.nav.saveAsWork}</span>
          </span>
          <button
            type="button"
            onClick={handleSaveCurrentGpsToSlot}
            className="sync-press px-2 py-1 rounded-md text-xs font-bold text-white whitespace-nowrap"
            style={{ backgroundColor: 'var(--sync-accent)' }}
          >
            {t.nav.useCurrentGps}
          </button>
        </div>
      )}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder={t.nav.searchPlaceholder}
          // With places to pick from, the keyboard would only cover them
          autoFocus={!hasRecentPlaces}
          className="flex-1 min-h-[42px] px-3 rounded-lg border text-sm focus:outline-none"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="sync-press flex items-center justify-center w-10 h-10 rounded-lg border shrink-0"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isLoading && (
        <div
          className="flex items-center gap-2 px-2 py-2 text-xs font-medium"
          style={{ color: 'var(--sync-ink-muted)' }}
        >
          <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'var(--sync-accent)' }} />
          <span>{t.nav.searchingPlaces}</span>
        </div>
      )}

      {error && (
        <div
          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <span className="truncate">{t.nav.searchUnavailable}</span>
          <button
            type="button"
            onClick={retry}
            className="font-bold underline shrink-0"
            style={{ color: 'var(--sync-accent)' }}
          >
            {t.common.retry}
          </button>
        </div>
      )}

      {!isLoading && query.trim().length < 2 && (
        <RecentPlacesList onSelect={handleSelectResult} />
      )}

      {results.length > 0 && (
        <div className="flex flex-col divide-y" style={{ borderColor: 'var(--sync-border)' }}>
          {results.map((dest) => (
            <button
              key={dest.id}
              type="button"
              onClick={() => handleSelectResult(dest)}
              className="sync-press flex items-center gap-2.5 py-2.5 px-2 text-left hover:opacity-85"
            >
              <span
                className="flex items-center justify-center w-8 h-8 rounded-lg text-white shrink-0"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <MapPin className="w-4 h-4" />
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className="text-sm font-semibold truncate"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {dest.name}
                </div>
                {dest.address && (
                  <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                    {dest.address}
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/** About 10 km/h */
const DRIVING_MPH = 6;

/** Lets Android finish closing a window before the same app opens again. */
const REOPEN_DELAY_MS = 500;
const REOPEN_RETRY_MS = 2000;
/** Android may drop the second of two apps started at once. */
const SECOND_WINDOW_DELAY_MS = 900;
/** A touch on the map means its window is gone, unless the window is only on its way. */
const MAP_WINDOW_OPENING_MS = 4000;

/** Shared look of everything floating on the map: one panel, equal cells, thin dividers. */
const mapPanelClass =
  'flex flex-col rounded-xl border shadow-md overflow-hidden divide-y divide-[var(--sync-border)]';
const mapPanelStyle = {
  backgroundColor: 'var(--sync-surface-raised)',
  borderColor: 'var(--sync-border-strong)',
  color: 'var(--sync-ink)',
};
const mapButtonClass = 'sync-press flex flex-col items-center justify-center gap-0.5 w-12 h-10 low:h-9';

export const NavigationScreen: React.FC = () => {
  const {
    resetTrip,
    updateNav,
    cancelRoute,
    requestRealGps,
    saveQuickPlace,
    startQuickPlaceRoute,
    formatSpeed,
    formatDistance,
    isDark,
    tunnelDemoStage,
    stopTunnelDemo,
    settings,
    updateSettings,
    apps,
    installedNativeApps,
    lang,
    t,
  } = useLauncher();
  const now = useClock();
  const { nav, trip } = useNav();

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [appsOpen, setAppsOpen] = useState<boolean>(false);
  const [recenterKey, setRecenterKey] = useState(0);
  // The flat map pictures can neither turn nor tilt
  const canTurnMap = settings.mapProvider === 'google' || vectorLookFor(isDark, settings) !== null;
  const windowAreaRef = useRef<HTMLDivElement>(null);
  const [swapPending, setSwapPending] = useState(false);
  /** A window opened on another screen stays where it is, so the map takes the room beside it. */
  const [windowPlace, setWindowPlace] = useState(findOpenAppWindow);
  const broughtWindowRef = useRef(windowPlace);
  const windowOnLeft = windowPlace
    ? windowPlace.left + windowPlace.right < 1
    : settings.appWindowSide === 'left';
  // Android places a window only when it opens, so the sides change once the old one is closed
  const splitWindow = useSplitForAppWindow(windowOnLeft ? 'left' : 'right', (packageName) => {
    if (!swapPending) return false;
    flushSync(() => {
      setSwapPending(false);
      setWindowPlace(null);
      updateSettings({ appWindowSide: windowOnLeft ? 'right' : 'left' });
    });
    window.setTimeout(() => {
      appWindow.openPackage(packageName);
      // Android sometimes drops a start that comes while the old window is still closing
      window.setTimeout(() => {
        if (splitWindow.isWindowMissing(packageName)) appWindow.openPackage(packageName);
      }, REOPEN_RETRY_MS);
    }, REOPEN_DELAY_MS);
    return true;
  }, windowPlace?.packageName);
  const mapAreaRef = useRef<HTMLDivElement>(null);
  /** Second app, in a window over the map, so that e.g. YouTube and Yanosik are seen together. */
  const [mapWindow, setMapWindow] = useState<{ packageName: string; openedAt: number } | null>(null);
  const secondWindowTimerRef = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(secondWindowTimerRef.current), []);

  /**
   * Opens the window beside the map and the one over it. A tap on the launcher can hide the open
   * window behind it, so both are started. The navigation goes last: it is the one that must not
   * be paused by Android.
   */
  const openBothWindows = (beside: string, overMap: string, uri = '') => {
    const open = (packageName: string) => {
      const target = packageName === beside ? windowAreaRef.current : mapAreaRef.current;
      if (target) openAppInWindow(packageName, target, packageName === overMap ? uri : '');
    };
    const [first, second] = isNavigationApp(beside) ? [overMap, beside] : [beside, overMap];
    splitWindow.hold();
    setMapWindow({ packageName: overMap, openedAt: performance.now() });
    open(first);
    window.clearTimeout(secondWindowTimerRef.current);
    secondWindowTimerRef.current = window.setTimeout(() => open(second), SECOND_WINDOW_DELAY_MS);
  };
  const appWindow = useAppWindow(windowAreaRef, splitWindow.open, (packageName, uri) => {
    const beside = splitWindow.packageName;
    // Two apps of the same sort replace each other; a navigation and another app go side by side
    if (!beside || isNavigationApp(beside) === isNavigationApp(packageName)) return false;
    if (!installedNativeApps.some((app) => app.packageName === packageName)) return false;
    openBothWindows(beside, packageName, uri);
    return true;
  });
  const handleMapTouch = (e: React.PointerEvent) => {
    if (!mapWindow || performance.now() - mapWindow.openedAt < MAP_WINDOW_OPENING_MS) return;
    const area = mapAreaRef.current?.getBoundingClientRect();
    const isInside =
      area && e.clientX > area.left && e.clientX < area.right && e.clientY > area.top && e.clientY < area.bottom;
    if (isInside) setMapWindow(null);
  };
  const split = splitWindow.packageName !== null;
  useEffect(() => {
    if (split) {
      const brought = broughtWindowRef.current;
      broughtWindowRef.current = null;
      const nextApp = takeNextApp();
      // The tap that led here may have hidden the window behind the launcher
      if (brought && nextApp) openBothWindows(brought.packageName, nextApp.packageName, nextApp.uri);
      else if (brought && windowAreaRef.current) openAppInWindow(brought.packageName, windowAreaRef.current);
      return;
    }
    setSwapPending(false);
    setMapWindow(null);
    setWindowPlace(null);
    window.clearTimeout(secondWindowTimerRef.current);
  }, [split]);
  const {
    nextTurn,
    available: directionsAvailable,
    voiceMissing,
    forgetVoiceMissing,
    setOtherNavigationOpen,
  } = useRouteGuide();
  const hasArrived = nextTurn?.arrived ?? false;
  useEffect(() => {
    if (hasArrived) setCardOpen(true);
  }, [hasArrived]);
  const navigationInWindow =
    isNavigationApp(splitWindow.packageName ?? '') || isNavigationApp(mapWindow?.packageName ?? '');
  useEffect(() => {
    setOtherNavigationOpen(navigationInWindow);
    return () => setOtherNavigationOpen(false);
  }, [navigationInWindow, setOtherNavigationOpen]);
  const toggleVoice = () => {
    if (!settings.voiceGuidance) speak(t.nav.voiceReady, lang);
    updateSettings({ voiceGuidance: !settings.voiceGuidance });
  };
  const voiceNotice = voiceMissing && settings.voiceGuidance && (
    <div role="status" className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
      <span className="min-w-0 flex-1 leading-tight">{t.nav.noVoice}</span>
      <button
        type="button"
        onClick={() => {
          forgetVoiceMissing();
          openVoiceSettings();
        }}
        className="sync-press shrink-0 min-h-[40px] px-3 rounded-lg"
        style={{ backgroundColor: 'var(--sync-accent)', color: 'var(--sync-accent-ink)' }}
      >
        {t.nav.noVoiceAction}
      </button>
      <button
        type="button"
        onClick={forgetVoiceMissing}
        aria-label={t.common.close}
        className="sync-press shrink-0 flex items-center justify-center w-10 h-10 rounded-lg"
      >
        <X className="w-5 h-5" />
      </button>
    </div>
  );

  const splitApp = apps.find((app) => app.packageName === splitWindow.packageName);
  const [assignSlot, setAssignSlot] = useState<'home' | 'work' | null>(null);
  const [query, setQuery] = useState<string>('');
  const [routeError, setRouteError] = useState<string | null>(null);

  // Under way only the turn matters. The card stays folded at the lights, until tapped.
  const isDriving = nav.speedMph >= DRIVING_MPH;
  const [cardOpen, setCardOpen] = useState(!isDriving);
  const isTyping = query.trim() !== '' || assignSlot !== null;
  const isTypingRef = useRef(isTyping);
  isTypingRef.current = isTyping;
  const destinationId = nav.activeMapDestination?.id;
  useEffect(() => setCardOpen(true), [destinationId]);
  useEffect(() => {
    if (!isDriving) return;
    setCardOpen(false);
    if (!isTypingRef.current) setSearchOpen(false);
  }, [destinationId, isDriving]);

  const speed = formatSpeed(nav.speedMph);
  const overspeed =
    settings.speedLimitMode !== 'off' && isOverSpeedLimit(
      nav.speedMph,
      nav.speedLimit?.limitKmh,
      settings.overspeedToleranceKmh
    );
  const originCenter = nav.gpsCoords
    ? { lat: nav.gpsCoords.lat, lng: nav.gpsCoords.lon }
    : nav.mapCenter;

  const wazeUrl = buildWazeUrl(nav.activeMapDestination, originCenter);
  const googleMapsUrl = buildGoogleMapsUrl(nav.activeMapDestination, originCenter);
  const yanosikUrl = buildYanosikUrl(nav.activeMapDestination, originCenter);

  const tripMiles = trip.distanceMeters / 1609.344;
  const avgSpeedMph =
    trip.movingSeconds >= 10 ? (trip.distanceMeters / trip.movingSeconds) * 2.23694 : 0;
  const avgSpeed = formatSpeed(avgSpeedMph);
  const tripTotalMin = Math.floor(trip.movingSeconds / 60);
  const tripTimeLabel =
    tripTotalMin >= 60
      ? `${Math.floor(tripTotalMin / 60)}h ${String(tripTotalMin % 60).padStart(2, '0')}m`
      : `${tripTotalMin}m ${String(Math.floor(trip.movingSeconds % 60)).padStart(2, '0')}s`;

  const isSavedAsHome =
    Boolean(nav.activeMapDestination && settings.savedPlaces.home) &&
    settings.savedPlaces.home?.id === nav.activeMapDestination?.id;
  const isSavedAsWork =
    Boolean(nav.activeMapDestination && settings.savedPlaces.work) &&
    settings.savedPlaces.work?.id === nav.activeMapDestination?.id;

  const handleQuickPlaceTap = (slot: 'home' | 'work') => {
    if (!startQuickPlaceRoute(slot)) {
      setAssignSlot(slot);
      setSearchOpen(true);
    }
  };

  const cycleViewMode = () => {
    const order: Array<'2d-heading' | '2d-north' | '3d'> = ['2d-heading', '3d', '2d-north'];
    const idx = order.indexOf(settings.mapView);
    updateSettings({ mapView: order[(idx + 1) % order.length] });
  };

  const viewModeLabel =
    settings.mapView === '3d' ? '3D' : settings.mapView === '2d-north' ? t.nav.view2dNorth : t.nav.view2dHead;

  const distanceMiles = nav.routeSummary ? nav.routeSummary.distanceMeters / 1609.344 : null;
  const durationMin = nav.routeSummary
    ? Math.max(1, Math.round(nav.routeSummary.durationMillis / 60000))
    : null;
  const arrivalTime =
    durationMin != null
      ? new Date(now.getTime() + durationMin * 60000).toLocaleTimeString(lang === 'pl' ? 'pl-PL' : 'en-US', {
          hour: settings.clock24h ? '2-digit' : 'numeric',
          minute: '2-digit',
          hour12: !settings.clock24h,
        })
      : null;

  const windowStyle = windowPlace
    ? { left: `${windowPlace.left * 100}%`, right: `${(1 - windowPlace.right) * 100}%` }
    : { [windowOnLeft ? 'left' : 'right']: '0.625rem', width: 'calc(50% - 1.25rem)' };
  const mapHalfWidth = !windowPlace
    ? '50%'
    : windowOnLeft
      ? `calc(${(1 - windowPlace.right) * 100}% - 0.625rem)`
      : `calc(${windowPlace.left * 100}% - 0.625rem)`;
  /** Beside the wide window of the home screen there is no room for it */
  const canSwapSides = !windowPlace || windowPlace.right - windowPlace.left < 0.52;

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* The map with all its controls; it folds to one half while an app window is open */}
      <div
        onPointerDownCapture={handleMapTouch}
        className={`relative h-full overflow-hidden ${split && windowOnLeft ? 'ml-auto' : ''}`}
        style={{ width: split ? mapHalfWidth : '100%' }}
      >
        <SyncMapView recenterKey={recenterKey} onRouteError={setRouteError} />

        <AppWindowNotice />
        {appsOpen && (
          <FavoriteAppsPopup
            windowsAvailable={appWindow.available}
            windowsEnabled={appWindow.enabled}
            onToggleWindows={appWindow.toggle}
            onOpen={appWindow.openApp}
            onClose={() => setAppsOpen(false)}
          />
        )}

        {/* Top-Left Destination Search / Active Route Card */}
        <div
          className="absolute top-2.5 left-2.5 right-16 sm:right-auto sm:w-[clamp(17rem,36vw,22.5rem)] max-w-[calc(100%-4.5rem)] flex flex-col gap-2 z-10"
          style={{ '--drawer-top': nav.activeMapDestination ? '6.25rem' : '1.25rem' } as React.CSSProperties}
        >
          {tunnelDemoStage ? (
            <div
              className="rounded-xl shadow-lg border flex items-center justify-between gap-2 px-3.5 py-2.5"
              style={{
                backgroundColor: 'var(--sync-surface-raised)',
                borderColor: 'var(--sync-border-strong)',
              }}
            >
              <div className="min-w-0">
                <div className="text-xs truncate" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.nav.demoTitle}
                </div>
                <div role="status" className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.nav.demoStages[tunnelDemoStage]}
                </div>
              </div>
              <button
                type="button"
                onClick={stopTunnelDemo}
                className="sync-press px-2.5 min-h-[44px] rounded-lg text-xs font-semibold text-white shrink-0"
                style={{ backgroundColor: 'var(--sync-danger)' }}
              >
                {t.nav.end}
              </button>
            </div>
          ) : nav.activeMapDestination ? (
            <div
              className="rounded-xl overflow-hidden shadow-lg border"
              style={{
                backgroundColor: 'var(--sync-surface-raised)',
                borderColor: 'var(--sync-border-strong)',
              }}
            >
              <div
                className="sync-my20-header flex items-stretch text-white"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <button
                  type="button"
                  onClick={() => setCardOpen((open) => !open)}
                  aria-expanded={cardOpen}
                  aria-label={cardOpen ? t.nav.foldRoute : t.nav.unfoldRoute}
                  className="flex-1 min-w-0 flex items-center gap-2.5 pl-3.5 pr-2.5 py-2.5 text-left"
                >
                  {nextTurn ? (
                    <>
                      <TurnIcon turn={nextTurn.turn} className="w-10 h-10 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xl font-bold leading-tight tabular-nums truncate">
                          {nextTurn.arrived
                            ? t.nav.arrived
                            : shownTurnDistance(nextTurn.distanceM, lang, settings.units)}
                        </div>
                        <div className="text-sm font-semibold leading-snug truncate">
                          {nextTurn.arrived ? nav.activeMapDestination.name : shownTurn(nextTurn.turn, lang)}
                        </div>
                        {!nextTurn.arrived && nextTurn.turn.place && (
                          <div className="text-xs font-medium opacity-90 truncate">
                            {nextTurn.turn.place}
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <CornerUpRight className="w-6 h-6 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium opacity-90 truncate">
                          {nav.activeMapDestination.address || t.nav.activeRouteFallback}
                        </div>
                        <div className="text-sm sm:text-base font-bold truncate">
                          {nav.activeMapDestination.name}
                        </div>
                      </div>
                    </>
                  )}
                  {!hasArrived && (
                    <ChevronDown
                      className={`w-6 h-6 shrink-0 transition-transform ${cardOpen ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  )}
                </button>
                {cardOpen && (
                  <button
                    type="button"
                    onClick={() => setSearchOpen((s) => !s)}
                    aria-label={t.nav.searchDestination}
                    className="sync-press self-center mr-3 flex items-center justify-center w-9 h-11 rounded-lg bg-white/15 hover:bg-white/25 shrink-0"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className={`px-3.5 narrow:px-2.5 py-2 flex flex-col gap-2 ${searchOpen ? 'short:hidden' : ''}`}>
                {cardOpen && nextTurn && !nextTurn.arrived && (
                  <div className="low:hidden text-sm font-semibold truncate" style={{ color: 'var(--sync-ink)' }}>
                    {nav.activeMapDestination.name}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <div className="flex items-center gap-2.5 narrow:gap-2 tabular-nums whitespace-nowrap min-w-0">
                    {durationMin != null && distanceMiles != null ? (
                      <>
                        <span className="font-bold" style={{ color: 'var(--sync-ink)' }}>
                          {durationMin} min
                        </span>
                        <span style={{ color: 'var(--sync-ink-muted)' }}>
                          {formatDistance(distanceMiles)}
                        </span>
                        {arrivalTime && (
                          <span style={{ color: 'var(--sync-ink-muted)' }}><span className="narrow:hidden">{t.nav.eta} </span>{arrivalTime}</span>
                        )}
                      </>
                    ) : (
                      <span className="whitespace-normal" style={{ color: 'var(--sync-ink-muted)' }}>
                        {routeError || t.nav.calculatingRoute}
                      </span>
                    )}
                  </div>
                  {cardOpen && (
                    <button
                      type="button"
                      onClick={() => {
                        setRouteError(null);
                        cancelRoute();
                      }}
                      className="sync-press px-2.5 min-h-[34px] rounded-lg text-xs font-semibold text-white shrink-0"
                      style={{ backgroundColor: 'var(--sync-danger)' }}
                    >
                      {t.nav.end}
                    </button>
                  )}
                </div>

                {/* Save active destination as Home / Work */}
                {cardOpen && (voiceNotice || <div className={`flex items-center gap-1.5 ${split ? 'short:hidden' : ''}`}>
                  <button
                    type="button"
                    onClick={() =>
                      nav.activeMapDestination && saveQuickPlace('home', nav.activeMapDestination)
                    }
                    className="sync-press flex-auto min-w-0 flex items-center justify-center gap-1 min-h-[32px] px-2 narrow:px-1.5 rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: isSavedAsHome
                        ? 'var(--sync-accent-soft)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: isSavedAsHome ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: isSavedAsHome ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                    }}
                  >
                    {isSavedAsHome ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Home className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {isSavedAsHome ? t.nav.savedAsHome : t.nav.setHome}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      nav.activeMapDestination && saveQuickPlace('work', nav.activeMapDestination)
                    }
                    className="sync-press flex-auto min-w-0 flex items-center justify-center gap-1 min-h-[32px] px-2 narrow:px-1.5 rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: isSavedAsWork
                        ? 'var(--sync-accent-soft)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: isSavedAsWork ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: isSavedAsWork ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                    }}
                  >
                    {isSavedAsWork ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">
                      {isSavedAsWork ? t.nav.savedAsWork : t.nav.setWork}
                    </span>
                  </button>
                </div>)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {voiceNotice && !searchOpen && (
                <div className="rounded-xl border shadow-md pl-3 pr-1 py-1" style={mapPanelStyle}>
                  {voiceNotice}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setAssignSlot(null);
                  setSearchOpen((s) => !s);
                }}
                className={`sync-press items-center gap-2.5 px-3.5 min-h-[46px] rounded-xl border shadow-md text-left ${searchOpen ? 'hidden' : 'flex'}`}
                style={{
                  backgroundColor: 'var(--sync-surface-raised)',
                  borderColor: 'var(--sync-border-strong)',
                  color: 'var(--sync-ink)',
                }}
              >
                <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                <span className="text-sm font-semibold truncate">{t.nav.searchDestination}</span>
              </button>

              <div className={`grid grid-cols-2 gap-1.5 ${searchOpen ? 'short:hidden' : ''}`}>
                <button
                  type="button"
                  onClick={() => handleQuickPlaceTap('home')}
                  className="sync-press flex items-center gap-2 px-3 min-h-[40px] rounded-xl border shadow-sm text-left min-w-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: settings.savedPlaces.home
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border-strong)',
                  }}
                >
                  <Home className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <div className="min-w-0">
                    <div
                      className="text-xs font-bold truncate"
                      style={{ color: 'var(--sync-ink)' }}
                    >
                      {settings.savedPlaces.home ? t.nav.homePlace : t.nav.setHome}
                    </div>
                    {settings.savedPlaces.home && (
                      <div
                        className="text-xs truncate"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {settings.savedPlaces.home.name}
                      </div>
                    )}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickPlaceTap('work')}
                  className="sync-press flex items-center gap-2 px-3 min-h-[40px] rounded-xl border shadow-sm text-left min-w-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: settings.savedPlaces.work
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border-strong)',
                  }}
                >
                  <Briefcase className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <div className="min-w-0">
                    <div
                      className="text-xs font-bold truncate"
                      style={{ color: 'var(--sync-ink)' }}
                    >
                      {settings.savedPlaces.work ? t.nav.workPlace : t.nav.setWork}
                    </div>
                    {settings.savedPlaces.work && (
                      <div
                        className="text-xs truncate"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {settings.savedPlaces.work.name}
                      </div>
                    )}
                  </div>
                </button>
              </div>
            </div>
          )}

          {searchOpen && settings.mapProvider === 'osm' && (
            <OsmSearchDrawer
              query={query}
              onQueryChange={setQuery}
              onClose={() => {
                setSearchOpen(false);
                setAssignSlot(null);
              }}
              biasLat={originCenter.lat}
              biasLng={originCenter.lng}
              assignSlot={assignSlot}
              onAssignComplete={() => setAssignSlot(null)}
            />
          )}

          {searchOpen && settings.mapProvider === 'google' && GOOGLE_MAPS_API_KEY && !isGmpQuotaExceeded() && (
            <PlacesSearchDrawer
              query={query}
              onQueryChange={setQuery}
              onClose={() => {
                setSearchOpen(false);
                setAssignSlot(null);
              }}
              biasLat={originCenter.lat}
              biasLng={originCenter.lng}
              assignSlot={assignSlot}
              onAssignComplete={() => setAssignSlot(null)}
            />
          )}
        </div>

        {/* Right-Side Sync 3 Map Controls Stack */}
        <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5 z-10">
          <div className={mapPanelClass} style={mapPanelStyle}>
            {GOOGLE_MAPS_API_KEY && (
              <button
                type="button"
                onClick={() =>
                  updateSettings({
                    mapProvider: settings.mapProvider === 'osm' ? 'google' : 'osm',
                  })
                }
                title={t.settings.mapProviderTitle}
                className={mapButtonClass}
              >
                <Layers className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                <span className="text-xs font-bold leading-none whitespace-nowrap">
                  {settings.mapProvider === 'osm' ? 'OSM' : 'Google'}
                </span>
              </button>
            )}
            {canTurnMap && (
              <button type="button" onClick={cycleViewMode} className={mapButtonClass}>
                <Compass className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                <span className="text-xs font-bold leading-none whitespace-nowrap">
                  {viewModeLabel}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                updateNav({
                  mapZoom: Math.min(20, nav.mapZoom + 1),
                  zoom: Math.min(2.1, Number((nav.zoom + 0.25).toFixed(2))),
                })
              }
              aria-label="Zoom in"
              className={mapButtonClass}
            >
              <Plus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateNav({
                  mapZoom: Math.max(4, nav.mapZoom - 1),
                  zoom: Math.max(0.75, Number((nav.zoom - 0.25).toFixed(2))),
                })
              }
              aria-label="Zoom out"
              className={mapButtonClass}
            >
              <Minus className="w-5 h-5" />
            </button>
          </div>

          <div
            className={`${mapPanelClass} ${split ? 'short:hidden' : ''}`}
            style={mapPanelStyle}
          >
            {directionsAvailable && (
              <button
                type="button"
                onClick={toggleVoice}
                aria-label={settings.voiceGuidance ? t.nav.voiceOff : t.nav.voiceOn}
                className={mapButtonClass}
                style={{ color: settings.voiceGuidance ? 'var(--sync-accent)' : 'var(--sync-ink-muted)' }}
              >
                {settings.voiceGuidance ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                requestRealGps();
                setRecenterKey((n) => n + 1);
              }}
              title="Center on device GPS"
              aria-label="Center on device GPS"
              className={mapButtonClass}
              style={{ color: nav.gpsCoords ? 'var(--sync-success)' : 'var(--sync-ink)' }}
            >
              <Crosshair className="w-5 h-5" />
            </button>
          </div>
        </div>

        {swapPending && (
          <div
            role="status"
            className="absolute left-2.5 bottom-[4rem] z-10 max-w-[calc(100%-1.25rem)] rounded-xl border shadow-md px-3 py-2 text-sm font-semibold"
            style={mapPanelStyle}
          >
            {t.nav.swapHint}
          </div>
        )}

        {/* Bottom Bar: One-Tap Yanosik / Waze / Google Maps on Left, Trip, Speedometer & Speed Limit Sign on Right */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none z-10">
          {/* Native Android Head Unit Navigation App Handoff Strip */}
          <div className={`pointer-events-auto shrink-0 flex items-stretch gap-1.5 ${tunnelDemoStage ? 'invisible' : searchOpen ? 'short:invisible' : ''}`}>
            {!nav.activeMapDestination && (
              <NavHandoffButtons
                yanosikUrl={yanosikUrl}
                wazeUrl={wazeUrl}
                googleMapsUrl={googleMapsUrl}
                mapsLabel={t.home.maps}
                activeDestination={nav.activeMapDestination}
                variant="nav-bar"
                compact={split}
                openInWindow={appWindow.enabled ? appWindow.openPackage : undefined}
              />
            )}
            <button
              type="button"
              onClick={() => setAppsOpen((v) => !v)}
              aria-expanded={appsOpen}
              aria-label={t.home.favoriteApps}
              className="sync-press flex items-center justify-center w-10 h-10 rounded-xl border shadow-md"
              style={{
                backgroundColor: appsOpen ? 'var(--sync-accent)' : 'var(--sync-surface-raised)',
                borderColor: appsOpen ? 'var(--sync-accent)' : 'var(--sync-border-strong)',
                color: appsOpen ? 'var(--sync-accent-ink)' : 'var(--sync-accent)',
              }}
            >
              <LayoutGrid className="w-5 h-5" />
            </button>
            {split && canSwapSides && (
              <button
                type="button"
                onClick={() => setSwapPending((v) => !v)}
                aria-pressed={swapPending}
                aria-label={t.nav.swapSides}
                title={t.nav.swapSides}
                className="sync-press flex items-center justify-center w-10 h-10 rounded-xl border shadow-md"
                style={{
                  backgroundColor: swapPending ? 'var(--sync-accent)' : 'var(--sync-surface-raised)',
                  borderColor: swapPending ? 'var(--sync-accent)' : 'var(--sync-border-strong)',
                  color: swapPending ? 'var(--sync-accent-ink)' : 'var(--sync-accent)',
                }}
              >
                <ArrowLeftRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* The trip gives way to the speed when a large interface scale leaves little room */}
          <div className="@container flex-1 min-w-0 flex items-center justify-end gap-2">
            <div
              className="sync-map-panel pointer-events-auto flex items-stretch h-10 rounded-xl border shadow-md overflow-hidden divide-x divide-[var(--sync-border)] shrink-0"
              style={{
                ...mapPanelStyle,
                outline: overspeed ? '1px solid var(--sync-danger)' : undefined,
              }}
            >
              <div className={`${split ? 'hidden' : 'hidden @min-[21rem]:flex'} items-center px-2.5`}>
                <div className="flex items-center gap-2.5 text-xs leading-tight">
                <div>
                  <div className="text-[0.625rem] font-bold uppercase tracking-wide" style={{ color: 'var(--sync-ink-subtle)' }}>
                    {t.nav.tripDistance}
                  </div>
                  <div className="font-mono-tabular font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {formatDistance(tripMiles)}
                  </div>
                </div>
                <div className="h-6 w-px" style={{ backgroundColor: 'var(--sync-border)' }} />
                <div>
                  <div className="text-[0.625rem] font-bold uppercase tracking-wide" style={{ color: 'var(--sync-ink-subtle)' }}>
                    {t.nav.tripTime}
                  </div>
                  <div className="font-mono-tabular font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {tripTimeLabel}
                  </div>
                </div>
                <div className="h-6 w-px hidden @min-[26rem]:block" style={{ backgroundColor: 'var(--sync-border)' }} />
                <div className="hidden @min-[26rem]:block">
                  <div className="text-[0.625rem] font-bold uppercase tracking-wide" style={{ color: 'var(--sync-ink-subtle)' }}>
                    {t.nav.tripAvg}
                  </div>
                  <div className="font-mono-tabular font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {avgSpeed.value} {avgSpeed.unit}
                  </div>
                </div>
              </div>
              </div>
              <button
                type="button"
                onClick={resetTrip}
                title={t.nav.resetTrip}
                aria-label={t.nav.resetTrip}
                className={`sync-press items-center justify-center w-9 ${split ? 'hidden' : 'hidden @min-[21rem]:flex'}`}
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <div className="flex items-center justify-center gap-1 px-2.5 min-w-[4.5rem]">
                <span
                  className="font-mono-tabular text-xl font-bold leading-none"
                  style={{ color: overspeed ? 'var(--sync-danger)' : 'var(--sync-ink)' }}
                >
                  {speed.value}
                </span>
                <span className="text-[0.6875rem] font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                  {speed.unit}
                </span>
              </div>
            </div>

            {settings.speedLimitMode === 'widgets' && nav.speedLimit && (
              <SpeedLimitSign
                limitKmh={nav.speedLimit.limitKmh}
                units={settings.units}
                overspeed={overspeed}
                size="sm"
                roadName={nav.speedLimit.roadName}
                titlePrefix={t.nav.speedLimit}
              />
            )}
          </div>
        </div>
      </div>

      {/* Where floating app windows open */}
      <div
        ref={windowAreaRef}
        aria-hidden="true"
        className="absolute inset-y-2.5 pointer-events-none"
        style={windowStyle}
      />

      {split && (
        <div
          ref={mapAreaRef}
          aria-hidden="true"
          className={`absolute inset-y-2.5 ${windowOnLeft ? 'right-2.5' : 'left-2.5'} pointer-events-none`}
          style={{ width: `calc(${mapHalfWidth} - 1.25rem)` }}
        />
      )}

      {/* Lies under the app window; seen when Android hides the window behind the launcher */}
      {split && (
        <div
          className="absolute inset-y-2.5 sync-panel rounded-xl p-4 flex flex-col items-center justify-center gap-3"
          style={windowStyle}
        >
          {splitWindow.loading ? (
            // No icons or buttons here: they would flash just before the app's own start screen
            <span className="text-sm font-semibold" style={{ color: 'var(--sync-ink-subtle)' }}>
              {t.nav.openingApp}
            </span>
          ) : (
            <>
              {splitApp && (
                <div
                  className="flex items-center gap-2.5 max-w-full text-base font-bold"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  <AppShortcutIcon app={splitApp} />
                  <span className="truncate">{splitApp.name}</span>
                </div>
              )}
              {[
                {
                  label: mapWindow ? t.nav.showBothWindows : t.nav.showAppWindow,
                  Icon: PictureInPicture2,
                  onClick: () => {
                    const beside = splitWindow.packageName ?? '';
                    if (mapWindow) openBothWindows(beside, mapWindow.packageName);
                    else appWindow.openPackage(beside);
                  },
                },
                { label: t.nav.fullMap, Icon: Maximize2, onClick: splitWindow.close },
              ].map(({ label, Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={onClick}
                  className="sync-press w-full max-w-[16rem] flex items-center justify-center gap-2 px-3 min-h-[3rem] rounded-xl border text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Icon className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                  <span>{label}</span>
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
};
