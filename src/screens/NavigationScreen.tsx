import React, { useCallback, useState } from 'react';
import {
  Briefcase,
  Check,
  Compass,
  CornerUpRight,
  Crosshair,
  ExternalLink,
  Home,
  Layers,
  Loader2,
  MapPin,
  Minus,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { useLauncher } from '../context/LauncherContext';
import { GOOGLE_MAPS_API_KEY } from '../components/SyncGoogleMap';
import { SyncMapView } from '../components/SyncMapView';
import { SpeedLimitSign } from '../components/SpeedLimitSign';
import { isOverSpeedLimit } from '../services/speedLimit';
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
  tryLaunchYanosikNative,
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
  const { setMapDestination, saveQuickPlace, t } = useLauncher();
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
      className="rounded-xl border shadow-xl p-2.5 flex flex-col gap-2 max-h-[55vh] overflow-y-auto"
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
            className="sync-press px-2 py-1 rounded-md text-[11px] font-bold text-white whitespace-nowrap"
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
          autoFocus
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
        <div className="px-2 py-1.5 text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.nav.typeDestinationHint}
        </div>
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
  const { setMapDestination, saveQuickPlace, lang, t } = useLauncher();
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
      className="rounded-xl border shadow-xl p-2.5 flex flex-col gap-2 max-h-[55vh] overflow-y-auto"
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
            className="sync-press px-2 py-1 rounded-md text-[11px] font-bold text-white whitespace-nowrap"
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
          autoFocus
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
        <div className="px-2 py-1.5 text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.nav.typeDestinationHint}
        </div>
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

export const NavigationScreen: React.FC = () => {
  const {
    nav,
    trip,
    resetTrip,
    updateNav,
    cancelRoute,
    requestRealGps,
    saveQuickPlace,
    startQuickPlaceRoute,
    formatSpeed,
    formatDistance,
    now,
    settings,
    updateSettings,
    lang,
    t,
  } = useLauncher();

  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [assignSlot, setAssignSlot] = useState<'home' | 'work' | null>(null);
  const [query, setQuery] = useState<string>('');
  const [routeError, setRouteError] = useState<string | null>(null);

  const speed = formatSpeed(nav.speedMph);
  const overspeed =
    settings.speedLimitMode !== 'off' && isOverSpeedLimit(nav.speedMph, nav.speedLimit?.limitKmh);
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
    const idx = order.indexOf(nav.viewMode);
    updateNav({ viewMode: order[(idx + 1) % order.length] });
  };

  const viewModeLabel =
    nav.viewMode === '3d' ? '3D' : nav.viewMode === '2d-north' ? t.nav.view2dNorth : t.nav.view2dHead;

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

  return (
    <div className="relative h-full w-full overflow-hidden">
      <SyncMapView onRouteError={setRouteError} />

      {/* Top-Left Destination Search / Active Route Card */}
      <div className="absolute top-2.5 left-2.5 right-16 sm:right-auto sm:w-[360px] flex flex-col gap-2 z-10">
        {nav.activeMapDestination ? (
          <div
            className="rounded-xl overflow-hidden shadow-lg border"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            <div
              className="flex items-center gap-2.5 px-3.5 py-2.5 text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              <CornerUpRight className="w-6 h-6 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium opacity-90 truncate">
                  {nav.activeMapDestination.address || t.nav.activeRouteFallback}
                </div>
                <div className="text-sm sm:text-base font-bold truncate">
                  {nav.activeMapDestination.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen((s) => !s)}
                aria-label={t.nav.searchDestination}
                className="sync-press flex items-center justify-center w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 shrink-0"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            <div className="px-3.5 py-2 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 tabular-nums min-w-0">
                  {durationMin != null && distanceMiles != null ? (
                    <>
                      <span className="font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {durationMin} min
                      </span>
                      <span style={{ color: 'var(--sync-ink-muted)' }}>
                        {formatDistance(distanceMiles)}
                      </span>
                      {arrivalTime && (
                        <span style={{ color: 'var(--sync-ink-muted)' }}>{t.nav.eta} {arrivalTime}</span>
                      )}
                    </>
                  ) : (
                    <span style={{ color: 'var(--sync-ink-muted)' }}>
                      {routeError || t.nav.calculatingRoute}
                    </span>
                  )}
                </div>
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
              </div>

              {/* Save active destination as Home / Work */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    nav.activeMapDestination && saveQuickPlace('home', nav.activeMapDestination)
                  }
                  className="sync-press flex-1 flex items-center justify-center gap-1 min-h-[32px] px-2 rounded-lg border text-[11px] font-semibold"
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
                    {isSavedAsHome ? t.nav.savedAsHome : t.nav.saveAsHome}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    nav.activeMapDestination && saveQuickPlace('work', nav.activeMapDestination)
                  }
                  className="sync-press flex-1 flex items-center justify-center gap-1 min-h-[32px] px-2 rounded-lg border text-[11px] font-semibold"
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
                    {isSavedAsWork ? t.nav.savedAsWork : t.nav.saveAsWork}
                  </span>
                </button>
              </div>

              {/* Direct Android App Handoff Row for Active Destination */}
              <div className="grid grid-cols-3 gap-1.5 pt-1 border-t" style={{ borderColor: 'var(--sync-border)' }}>
                <a
                  href={wazeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sync-press flex items-center justify-center gap-1 min-h-[38px] px-2 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: '#0284c7' }}
                >
                  <Navigation className="w-3.5 h-3.5 shrink-0" />
                  <span>Waze</span>
                </a>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sync-press flex items-center justify-center gap-1 min-h-[38px] px-2 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: '#15803d' }}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>Maps</span>
                </a>
                <a
                  href={yanosikUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => {
                    if (tryLaunchYanosikNative(nav.activeMapDestination)) {
                      e.preventDefault();
                    }
                  }}
                  className="sync-press flex items-center justify-center gap-1 min-h-[38px] px-2 rounded-lg text-xs font-bold text-white"
                  style={{ backgroundColor: '#dc2626' }}
                >
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>Yanosik</span>
                </a>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAssignSlot(null);
                setSearchOpen((s) => !s);
              }}
              className="sync-press flex items-center gap-2.5 px-3.5 min-h-[46px] rounded-xl border shadow-md text-left"
              style={{
                backgroundColor: 'var(--sync-surface-raised)',
                borderColor: 'var(--sync-border-strong)',
                color: 'var(--sync-ink)',
              }}
            >
              <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
              <span className="text-sm font-semibold truncate">{t.nav.searchDestination}</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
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
                      className="text-[10px] truncate"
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
                      className="text-[10px] truncate"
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
        <button
          type="button"
          onClick={() =>
            updateSettings({
              mapProvider: settings.mapProvider === 'osm' ? 'google' : 'osm',
            })
          }
          title={t.settings.mapProviderTitle}
          className="sync-press flex flex-col items-center justify-center w-12 h-12 rounded-xl border shadow-md"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border-strong)',
            color: 'var(--sync-ink)',
          }}
        >
          <Layers className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
          <span className="text-[9px] font-bold mt-0.5 whitespace-nowrap">
            {settings.mapProvider === 'osm' ? 'OSM' : 'Google'}
          </span>
        </button>

        <button
          type="button"
          onClick={cycleViewMode}
          className="sync-press flex flex-col items-center justify-center w-12 h-12 rounded-xl border shadow-md"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border-strong)',
            color: 'var(--sync-ink)',
          }}
        >
          <Compass className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
          <span className="text-[9px] font-bold mt-0.5 whitespace-nowrap">{viewModeLabel}</span>
        </button>

        <div
          className="flex flex-col rounded-xl border shadow-md overflow-hidden"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border-strong)',
          }}
        >
          <button
            type="button"
            onClick={() =>
              updateNav({
                mapZoom: Math.min(20, nav.mapZoom + 1),
                zoom: Math.min(2.1, Number((nav.zoom + 0.25).toFixed(2))),
              })
            }
            aria-label="Zoom in"
            className="sync-press flex items-center justify-center w-12 h-11 border-b"
            style={{ borderColor: 'var(--sync-border)', color: 'var(--sync-ink)' }}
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
            className="sync-press flex items-center justify-center w-12 h-11"
            style={{ color: 'var(--sync-ink)' }}
          >
            <Minus className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => updateNav({ voiceGuidance: !nav.voiceGuidance })}
          aria-label="Toggle voice guidance"
          className="sync-press flex items-center justify-center w-12 h-11 rounded-xl border shadow-md"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border-strong)',
            color: nav.voiceGuidance ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
          }}
        >
          {nav.voiceGuidance ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={requestRealGps}
          title="Center on device GPS"
          aria-label="Center on device GPS"
          className="sync-press flex items-center justify-center w-12 h-11 rounded-xl border shadow-md"
          style={{
            backgroundColor: 'var(--sync-surface-raised)',
            borderColor: 'var(--sync-border-strong)',
            color: nav.gpsCoords ? 'var(--sync-success)' : 'var(--sync-ink)',
          }}
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom Bar: One-Tap Yanosik / Waze / Google Maps on Left, Trip, Speedometer & Speed Limit Sign on Right */}
      <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none z-10">
        {/* Native Android Head Unit Navigation App Handoff Buttons */}
        <div className="flex items-center gap-1.5 pointer-events-auto shrink-0">
          <a
            href={yanosikUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (tryLaunchYanosikNative(nav.activeMapDestination)) {
                e.preventDefault();
              }
            }}
            className="sync-press flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border shadow-md text-xs sm:text-sm font-bold text-white whitespace-nowrap"
            style={{ backgroundColor: '#dc2626', borderColor: '#b91c1c' }}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>Yanosik</span>
          </a>

          <a
            href={wazeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sync-press flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border shadow-md text-xs sm:text-sm font-bold text-white whitespace-nowrap"
            style={{ backgroundColor: '#0284c7', borderColor: '#0369a1' }}
          >
            <Navigation className="w-4 h-4 shrink-0" />
            <span>Waze</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-85 shrink-0 hidden md:inline" />
          </a>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="sync-press flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border shadow-md text-xs sm:text-sm font-bold text-white whitespace-nowrap"
            style={{ backgroundColor: '#15803d', borderColor: '#166534' }}
          >
            <MapPin className="w-4 h-4 shrink-0" />
            <span>Google Maps</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-85 shrink-0 hidden md:inline" />
          </a>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto min-w-0">
          <div
            className="hidden sm:flex items-center gap-2.5 px-3 min-h-[44px] rounded-xl border shadow-md"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            <div className="flex items-center gap-3 text-sm leading-tight">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--sync-ink-subtle)' }}>
                  {t.nav.tripDistance}
                </div>
                <div className="font-mono-tabular font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {formatDistance(tripMiles)}
                </div>
              </div>
              <div className="h-6 w-px" style={{ backgroundColor: 'var(--sync-border)' }} />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--sync-ink-subtle)' }}>
                  {t.nav.tripTime}
                </div>
                <div className="font-mono-tabular font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {tripTimeLabel}
                </div>
              </div>
              <div className="h-6 w-px hidden md:block" style={{ backgroundColor: 'var(--sync-border)' }} />
              <div className="hidden md:block">
                <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: 'var(--sync-ink-subtle)' }}>
                  {t.nav.tripAvg}
                </div>
                <div className="font-mono-tabular font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {avgSpeed.value} {avgSpeed.unit}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={resetTrip}
              title={t.nav.resetTrip}
              aria-label={t.nav.resetTrip}
              className="sync-press flex items-center justify-center w-8 h-8 rounded-lg border shrink-0"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
                color: 'var(--sync-ink-muted)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            className="flex items-baseline gap-1.5 px-3 py-2 rounded-xl border shadow-md shrink-0"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: overspeed ? 'var(--sync-danger)' : 'var(--sync-border-strong)',
            }}
          >
            <span
              className="font-mono-tabular text-2xl font-bold leading-none"
              style={{ color: overspeed ? 'var(--sync-danger)' : 'var(--sync-ink)' }}
            >
              {speed.value}
            </span>
            <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
              {speed.unit}
            </span>
          </div>

          {settings.speedLimitMode === 'widgets' && nav.speedLimit && (
            <SpeedLimitSign
              limitKmh={nav.speedLimit.limitKmh}
              units={settings.units}
              overspeed={overspeed}
              size="lg"
              roadName={nav.speedLimit.roadName}
              titlePrefix={t.nav.speedLimit}
            />
          )}
        </div>
      </div>
    </div>
  );
};
