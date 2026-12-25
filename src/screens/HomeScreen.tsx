import React, { useEffect, useRef, useState } from 'react';
import {
  Bluetooth,
  Briefcase,
  Calculator,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudSun,
  CornerUpRight,
  Gauge,
  Home,
  LayoutGrid,
  Music2,
  Navigation,
  Pause,
  Phone,
  PhoneCall,
  Play,
  Radio,
  Settings,
  SkipBack,
  SkipForward,
  Sliders,
  Smartphone,
  Video,
} from 'lucide-react';
import { useLauncher, useNav } from '../context/LauncherContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { CoverArt } from '../components/CoverArt';
import { TrackProgressBar } from '../components/PlaybackProgress';
import { SyncMapView } from '../components/SyncMapView';
import { My20NextIcon, My20PauseIcon, My20PlayIcon, My20PrevIcon } from '../components/SyncIcons';
import { PolishRadioLogo } from '../components/PolishRadioLogo';
import { HomeWeatherPanel } from '../components/HomeWeatherPanel';
import { NavHandoffButtons } from '../components/NavHandoffButtons';
import { SpeedLimitSign } from '../components/SpeedLimitSign';
import { isOverSpeedLimit } from '../services/speedLimit';
import { AndroidAppItem } from '../types/launcher';
import {
  canOpenAppsInWindow,
  getAppWindowSupport,
  openAppInWindow,
  openNativeDeveloperOptions,
} from '../utils/androidBridge';
import {
  buildGoogleMapsUrl,
  buildWazeUrl,
  buildYanosikUrl,
} from '../utils/navHandoff';

function renderShortcutIcon(key: string) {
  const cls = 'w-5 h-5';
  switch (key) {
    case 'navigation':
      return <Navigation className={cls} />;
    case 'music':
      return <Music2 className={cls} />;
    case 'gauge':
      return <Gauge className={cls} />;
    case 'sliders':
      return <Sliders className={cls} />;
    case 'video':
      return <Video className={cls} />;
    case 'cloud':
      return <CloudSun className={cls} />;
    case 'radio':
      return <Radio className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'bluetooth':
      return <Bluetooth className={cls} />;
    case 'calculator':
      return <Calculator className={cls} />;
    case 'settings':
      return <Settings className={cls} />;
    default:
      return <Smartphone className={cls} />;
  }
}

export const HomeScreen: React.FC = () => {
  const {
    setActiveTab,
    isAndroidApk,
    phonePermissions,
    requestAndroidPhonePermissions,
    settings,
    updateSettings,
    startQuickPlaceRoute,
    audioSource,
    isPlaying,
    togglePlay,
    currentTrack,
    nextTrackOrStation,
    prevTrackOrStation,
    fmFreq,
    amFreq,
    stationInfo,
    activeNetRadioStation,
    netRadioStatus,
    netRadioNowPlaying,
    connectedDevice,
    contacts,
    recents,
    nativeMedia,
    nothingPlaying,
    setAudioSource,
    openAndroidMediaAccessSettings,
    activeCall,
    startCall,
    endCall,
    apps,
    getAppIconUrl,
    launchAndroidApp,
    formatSpeed,
    formatDistance,
    t,
  } = useLauncher();
  const { nav, trip } = useNav();

  const [showTripBadge, setShowTripBadge] = useState<boolean>(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef<boolean>(false);
  const audioRowRef = useRef<HTMLDivElement | null>(null);
  const [audioArtPx, setAudioArtPx] = useState<number>(84);

  const handleAudioPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
    didSwipeRef.current = false;
  };

  const handleAudioPointerUp = (e: React.PointerEvent<HTMLElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      didSwipeRef.current = true;
      if (dx < 0) nextTrackOrStation();
      else prevTrackOrStation();
    }
  };

  const handleAudioClickCapture = (e: React.MouseEvent<HTMLElement>) => {
    if (didSwipeRef.current) {
      e.preventDefault();
      e.stopPropagation();
      didSwipeRef.current = false;
    }
  };

  const speed = formatSpeed(nav.speedMph);
  const overspeed =
    settings.speedLimitMode !== 'off' && isOverSpeedLimit(
      nav.speedMph,
      nav.speedLimit?.limitKmh,
      settings.overspeedToleranceKmh
    );
  const pinnedApps: AndroidAppItem[] = apps.filter((a) => a.pinnedToHome);
  // Very low screens have no room for phone + apps at once: a switch picks one of them
  const isLowScreen = useMediaQuery('(max-height: 440px)');
  const quickDialLimit = isLowScreen ? 4 : 2;
  const favContacts = contacts.filter((c) => c.favorite).slice(0, quickDialLimit);
  const quickDialEntries: Array<{ id: string; name: string; phone: string }> =
    favContacts.length > 0
      ? favContacts
      : recents.length > 0
      ? recents.slice(0, quickDialLimit)
      : contacts.slice(0, quickDialLimit);
  const needsContactsAccess = isAndroidApk && !phonePermissions.contacts;
  const isRadio = audioSource === 'fm' || audioSource === 'am';
  const isNetRadio = audioSource === 'netradio';
  const isMy20Skin = settings.skin.startsWith('sync34-my20');
  const showWeather = settings.homeLeftWidget === 'weather';
  const showQuickSwitch = isLowScreen && !settings.homeHidePhoneCard && !activeCall;
  const showQuickContacts = showQuickSwitch && settings.homeQuickTile === 'contacts';
  const hidePhoneCard = (settings.homeHidePhoneCard || isLowScreen) && !activeCall;
  const hideAppRow = isLowScreen && (Boolean(activeCall) || showQuickContacts);
  const contactsCollapsed = settings.homeContactsCollapsed && !activeCall;
  const expandedAudioArt = contactsCollapsed || hidePhoneCard;

  useEffect(() => {
    const el = audioRowRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const maxCap = expandedAudioArt ? 148 : 96;
      const maxByWidth = Math.floor(rect.width * 0.36);
      const maxByHeight = Math.floor(rect.height - 2);
      const computed = Math.max(48, Math.min(maxByHeight, maxByWidth, maxCap));
      setAudioArtPx((prev) => (Math.abs(prev - computed) >= 2 ? computed : prev));
    };
    updateSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [expandedAudioArt, audioSource, settings.uiScale, isLowScreen, nothingPlaying]);

  const originCenter = nav.gpsCoords
    ? { lat: nav.gpsCoords.lat, lng: nav.gpsCoords.lon }
    : nav.mapCenter;
  const wazeUrl = buildWazeUrl(nav.activeMapDestination, originCenter);
  const googleMapsUrl = buildGoogleMapsUrl(nav.activeMapDestination, originCenter);
  const yanosikUrl = buildYanosikUrl(nav.activeMapDestination, originCenter);
  const tripMiles = trip.distanceMeters / 1609.344;
  const tripMins = Math.floor(trip.movingSeconds / 60);

  const routeMiles = nav.routeSummary ? nav.routeSummary.distanceMeters / 1609.344 : null;
  const routeMin = nav.routeSummary
    ? Math.max(1, Math.round(nav.routeSummary.durationMillis / 60000))
    : null;

  const musicChoiceStyle = {
    backgroundColor: 'var(--sync-surface-subtle)',
    borderColor: 'var(--sync-border)',
    color: 'var(--sync-ink)',
  };

  const musicChoiceIcon = phonePermissions.mediaListener ? 'w-14 h-14 short:w-9 short:h-9' : 'w-9 h-9';

  const sourceLabel = nothingPlaying
    ? t.audio.chooseMusic
    : audioSource === 'fm'
      ? t.home.fmRadio
      : audioSource === 'am'
        ? t.home.amRadio
        : audioSource === 'netradio'
          ? t.audio.netRadioSource
          : nativeMedia?.active && nativeMedia.appName
            ? `${nativeMedia.appName} · ${t.home.liveSuffix}`
            : audioSource === 'spotify'
              ? 'Spotify'
              : audioSource === 'bluetooth'
                ? t.home.btAudio
                : t.home.usbMedia;

  // Floating app windows over the map tile (only where Android itself supports them)
  const leftTileRef = useRef<HTMLElement>(null);
  const windowsAvailable = canOpenAppsInWindow();
  const [windowRefused, setWindowRefused] = useState(false);
  useEffect(() => {
    const onResult = (e: Event) =>
      setWindowRefused(!(e as CustomEvent<{ windowed: boolean }>).detail.windowed);
    window.addEventListener('sync3-android-app-window', onResult);
    return () => window.removeEventListener('sync3-android-app-window', onResult);
  }, []);
  const openInWindow = (packageName: string, uri = '') =>
    settings.homeAppsInWindow &&
    windowsAvailable &&
    Boolean(leftTileRef.current && openAppInWindow(packageName, leftTileRef.current, uri));

  const quickDial =
    quickDialEntries.length > 0 ? (
      <div className="grid grid-cols-2 gap-2 low:gap-1.5 low:flex-1 low:auto-rows-fr">
        {quickDialEntries.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => startCall(entry.name, entry.phone)}
            className="sync-press flex items-center gap-2 px-2.5 min-h-[2.5rem] low:min-h-[2.1rem] rounded-lg border text-left min-w-0"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
            }}
          >
            <PhoneCall
              className="w-3.5 h-3.5 shrink-0"
              style={{ color: 'var(--sync-accent)' }}
            />
            <span
              className="text-xs sm:text-sm font-semibold truncate"
              style={{ color: 'var(--sync-ink)' }}
            >
              {entry.name}
            </span>
          </button>
        ))}
      </div>
    ) : (
      <button
        type="button"
        onClick={needsContactsAccess ? requestAndroidPhonePermissions : () => setActiveTab('phone')}
        className="sync-press w-full low:w-auto low:flex-1 flex items-center justify-center gap-2 px-3 min-h-[2.5rem] rounded-lg border text-xs sm:text-sm font-semibold"
        style={{
          backgroundColor: 'var(--sync-surface-subtle)',
          borderColor: 'var(--sync-border)',
          color: 'var(--sync-ink)',
        }}
      >
        <Phone className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
        <span>{needsContactsAccess ? t.home.allowContacts : t.home.openPhoneSync}</span>
      </button>
    );

  return (
    <div className="h-full w-full p-2.5 sm:p-3 grid grid-cols-1 md:grid-cols-12 md:grid-rows-[minmax(0,1fr)] gap-2.5 sm:gap-3 overflow-y-auto md:overflow-hidden">
      {/* LEFT HALF (Iconic Sync 3 Primary Tile — Toggleable between Live Navi & Weather) */}
      <section
        ref={leftTileRef}
        aria-label={showWeather ? 'Weather widget' : 'Navigation preview'}
        className="sync-panel relative md:col-span-7 rounded-xl overflow-hidden flex flex-col min-h-[200px] md:min-h-0 md:h-full"
      >
        {windowRefused && (
          <div
            role="status"
            className="absolute inset-x-2.5 top-1/2 -translate-y-1/2 z-30 rounded-xl border p-3 shadow-lg"
            style={{
              backgroundColor: 'var(--sync-surface-raised)',
              borderColor: 'var(--sync-border-strong)',
            }}
          >
            <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
              {t.home.windowNotSupported}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
              {t.home.windowNotSupportedHint}
            </div>
            <div className="text-xs mt-1" style={{ color: 'var(--sync-ink-muted)' }}>
              {getAppWindowSupport()}
            </div>
            <div className="flex gap-2 mt-2">
              <button
                type="button"
                onClick={openNativeDeveloperOptions}
                className="sync-press flex-1 min-h-[2.5rem] rounded-lg border text-xs font-semibold"
                style={musicChoiceStyle}
              >
                {t.home.developerOptions}
              </button>
              <button
                type="button"
                onClick={() => setWindowRefused(false)}
                className="sync-press flex-1 min-h-[2.5rem] rounded-lg border text-xs font-semibold"
                style={musicChoiceStyle}
              >
                OK
              </button>
            </div>
          </div>
        )}
        {(() => {
          const modeSwitch = (
            <div
              role="tablist"
              aria-label="Home left widget mode"
              className="flex items-center h-10 p-0.5 rounded-lg border shrink-0"
              style={{
                backgroundColor: 'var(--sync-surface-raised)',
                borderColor: 'var(--sync-border-strong)',
              }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={!showWeather}
                onClick={() => updateSettings({ homeLeftWidget: 'navi' })}
                className="sync-press flex items-center gap-1.5 px-2.5 h-full rounded-md text-xs font-bold transition-colors"
                style={{
                  backgroundColor: !showWeather ? 'var(--sync-accent)' : 'transparent',
                  color: !showWeather ? '#ffffff' : 'var(--sync-ink-muted)',
                }}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{t.home.navi}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showWeather}
                onClick={() => updateSettings({ homeLeftWidget: 'weather' })}
                className="sync-press flex items-center gap-1.5 px-2.5 h-full rounded-md text-xs font-bold transition-colors"
                style={{
                  backgroundColor: showWeather ? 'var(--sync-accent)' : 'transparent',
                  color: showWeather ? '#ffffff' : 'var(--sync-ink-muted)',
                }}
              >
                <CloudSun className="w-3.5 h-3.5" />
                <span>{t.home.weather}</span>
              </button>
            </div>
          );

          if (showWeather) {
            return <HomeWeatherPanel headerToggle={modeSwitch} />;
          }

          return (
            <div className="relative flex-1 w-full h-full">
              <div className="absolute top-2.5 right-2.5 z-20 shadow-md rounded-lg">
                {modeSwitch}
              </div>
              <SyncMapView compact onMapClick={() => setActiveTab('nav')} />

            {/* Top-left Active Route Banner or Quick Navigation Trigger */}
            {nav.activeMapDestination ? (
              <button
                type="button"
                onClick={() => setActiveTab('nav')}
                className="sync-press absolute top-2.5 left-2.5 max-w-[calc(100%-190px)] flex items-center gap-2 px-3 py-1.5 rounded-lg text-left text-white shadow-md z-10"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <CornerUpRight className="w-5 h-5 shrink-0" />
                <div className="min-w-0">
                  {routeMiles != null && routeMin != null && (
                    <div className="text-xs font-medium opacity-90 tabular-nums">
                      {formatDistance(routeMiles)} · {routeMin} min
                    </div>
                  )}
                  <div className="text-xs sm:text-sm font-semibold truncate">
                    {nav.activeMapDestination.name}
                  </div>
                </div>
              </button>
            ) : (
              <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 max-w-[calc(100%-190px)]">
                <button
                  type="button"
                  onClick={() => setActiveTab('nav')}
                  aria-label={t.home.openMap}
                  className="sync-press flex items-center gap-1.5 px-2.5 min-h-[2.5rem] rounded-lg border text-xs sm:text-sm font-semibold shadow-sm whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: 'var(--sync-border-strong)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Navigation className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="narrow:hidden">{t.home.openMap}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!startQuickPlaceRoute('home')) setActiveTab('nav');
                  }}
                  title={settings.savedPlaces.home?.name || t.nav.setHome}
                  className="sync-press flex items-center gap-1 px-2.5 min-h-[2.5rem] rounded-lg border text-xs font-semibold shadow-sm whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: settings.savedPlaces.home
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border-strong)',
                    color: settings.savedPlaces.home ? 'var(--sync-ink)' : 'var(--sync-ink-muted)',
                  }}
                >
                  <Home className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="hidden sm:inline">{t.home.homePlace}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!startQuickPlaceRoute('work')) setActiveTab('nav');
                  }}
                  title={settings.savedPlaces.work?.name || t.nav.setWork}
                  className="sync-press flex items-center gap-1 px-2.5 min-h-[2.5rem] rounded-lg border text-xs font-semibold shadow-sm whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: settings.savedPlaces.work
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border-strong)',
                    color: settings.savedPlaces.work ? 'var(--sync-ink)' : 'var(--sync-ink-muted)',
                  }}
                >
                  <Briefcase className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span className="hidden sm:inline">{t.home.workPlace}</span>
                </button>
              </div>
            )}

            {/* Bottom-left Quick Yanosik, Waze & Google Maps Android Handoff Strip */}
            <div className="absolute bottom-2.5 left-2.5 z-10">
              <NavHandoffButtons
                yanosikUrl={yanosikUrl}
                wazeUrl={wazeUrl}
                googleMapsUrl={googleMapsUrl}
                mapsLabel={t.home.maps}
                activeDestination={nav.activeMapDestination}
                variant="home"
                appWindow={
                  windowsAvailable
                    ? {
                        enabled: settings.homeAppsInWindow,
                        label: t.home.appsInWindow,
                        onToggle: () =>
                          updateSettings({ homeAppsInWindow: !settings.homeAppsInWindow }),
                        open: openInWindow,
                      }
                    : undefined
                }
              />
            </div>

            {/* Bottom-right Live Speed Readout & Trip Computer + Speed Limit Sign */}
            <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTripBadge((v) => !v)}
                className="sync-press flex items-center gap-2.5 px-3 py-1.5 rounded-lg border shadow-sm text-left"
                style={{
                  backgroundColor: 'var(--sync-surface-raised)',
                  borderColor: overspeed ? 'var(--sync-danger)' : 'var(--sync-border-strong)',
                }}
              >
                <div className="flex items-baseline gap-1">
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
                {(showTripBadge || trip.distanceMeters >= 100) && (
                  <div
                    className="pl-2 border-l flex flex-col leading-tight"
                    style={{ borderColor: 'var(--sync-border)' }}
                  >
                    <span
                      className="text-xs font-bold uppercase tracking-wide"
                      style={{ color: 'var(--sync-ink-subtle)' }}
                    >
                      {t.home.trip}
                    </span>
                    <span
                      className="font-mono-tabular text-xs font-bold"
                      style={{ color: 'var(--sync-ink)' }}
                    >
                      {formatDistance(tripMiles)}
                      {showTripBadge ? ` · ${tripMins}m` : ''}
                    </span>
                  </div>
                )}
              </button>
              {settings.speedLimitMode === 'widgets' && nav.speedLimit && (
                <SpeedLimitSign
                  limitKmh={nav.speedLimit.limitKmh}
                  units={settings.units}
                  overspeed={overspeed}
                  size="md"
                  roadName={nav.speedLimit.roadName}
                  titlePrefix={t.nav.speedLimit}
                />
              )}
            </div>
            </div>
          );
        })()}
      </section>

      {/* RIGHT HALF (Stacked Sync 3 Audio Tile + Phone & Android Launcher Shortcuts Tile) */}
      <div className="md:col-span-5 flex flex-col gap-2.5 sm:gap-3 min-h-0">
        {/* TOP RIGHT: Audio Now Playing Tile (Swipe Left/Right to Change, Tap Cover to Play/Pause) */}
        <section
          aria-label="Audio widget"
          onPointerDown={handleAudioPointerDown}
          onPointerUp={handleAudioPointerUp}
          onPointerCancel={() => {
            swipeStartRef.current = null;
          }}
          onClickCapture={handleAudioClickCapture}
          className="sync-panel flex-1 rounded-xl p-2.5 sm:p-3 short:p-2 flex flex-col gap-2 short:gap-1.5 min-h-0 overflow-y-auto overscroll-contain touch-pan-y select-none"
        >
          <div className="flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="flex items-center gap-1.5 text-left min-w-0 hover:opacity-80"
            >
              {isRadio || isNetRadio ? (
                <Radio className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
              ) : (
                <Music2 className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
              )}
              <span
                className="text-xs font-semibold tracking-wide truncate"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                {sourceLabel}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="text-xs font-semibold whitespace-nowrap shrink-0 hover:underline"
              style={{ color: 'var(--sync-accent)' }}
            >
              {t.home.sources}
            </button>
          </div>

          {nothingPlaying ? (
            <div className="flex-1 flex flex-col gap-2 min-h-0">
              <div className="flex-1 grid grid-cols-2 gap-2 min-h-[4.5rem] short:min-h-[2.5rem]">
                {settings.enabledAudioSources.netradio !== false && (
                  <button
                    type="button"
                    onClick={() => setAudioSource('netradio')}
                    className="sync-press flex flex-col short:flex-row items-center justify-center gap-1.5 p-2 short:p-1 rounded-xl border min-w-0"
                    style={musicChoiceStyle}
                  >
                    <PolishRadioLogo
                      stationId={activeNetRadioStation.id}
                      station={activeNetRadioStation}
                      className={`${musicChoiceIcon} rounded-lg overflow-hidden`}
                    />
                    <span className="text-sm font-bold truncate max-w-full">
                      {activeNetRadioStation.name}
                    </span>
                  </button>
                )}
                {(() => {
                  const spotify = apps.find((a) => a.packageName === 'com.spotify.music');
                  const icon = spotify && getAppIconUrl(spotify.packageName);
                  return (
                    <button
                      type="button"
                      onClick={() => (spotify ? launchAndroidApp(spotify) : setActiveTab('audio'))}
                      className="sync-press flex flex-col short:flex-row items-center justify-center gap-1.5 p-2 short:p-1 rounded-xl border min-w-0"
                      style={musicChoiceStyle}
                    >
                      {icon ? (
                        <img src={icon} alt="" className={`${musicChoiceIcon} object-contain`} />
                      ) : (
                        <span
                          className={`flex items-center justify-center ${musicChoiceIcon} rounded-lg text-white`}
                          style={{ backgroundColor: spotify?.accentColor ?? 'var(--sync-accent)' }}
                        >
                          <Music2 className="w-7 h-7" />
                        </span>
                      )}
                      <span className="text-sm font-bold truncate max-w-full">
                        {spotify?.name ?? t.home.sources}
                      </span>
                    </button>
                  );
                })()}
              </div>
              {!phonePermissions.mediaListener && (
                <button
                  type="button"
                  onClick={openAndroidMediaAccessSettings}
                  className="sync-press shrink-0 min-h-[2.5rem] px-3 rounded-lg border text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--sync-accent-soft)',
                    borderColor: 'var(--sync-accent)',
                    color: 'var(--sync-accent)',
                  }}
                >
                  {t.audio.showWhatPlays}
                </button>
              )}
            </div>
          ) : isRadio ? (
            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="flex-1 min-h-[3.5rem] flex items-center justify-between gap-3 text-left overflow-hidden"
            >
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <span
                    className="font-display text-3xl sm:text-4xl font-bold tabular-nums tracking-tight"
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    {audioSource === 'fm' ? fmFreq.toFixed(1) : amFreq}
                  </span>
                  <span
                    className="text-sm font-semibold"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    {audioSource === 'fm' ? 'FM' : 'AM'}
                  </span>
                </div>
                <div
                  className="text-xs sm:text-sm font-medium mt-0.5 truncate"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  {stationInfo.callsign} · {stationInfo.genre}
                </div>
              </div>
            </button>
          ) : isNetRadio ? (
            <div
              ref={audioRowRef}
              className="flex items-center gap-3 min-w-0 min-h-[3.5rem] flex-1 overflow-hidden"
            >
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="sync-press rounded-xl overflow-hidden shrink-0 border shadow-sm"
                style={{
                  width: `${audioArtPx}px`,
                  height: `${audioArtPx}px`,
                  borderColor: 'var(--sync-border)',
                  backgroundColor: 'var(--sync-surface-subtle)',
                }}
              >
                <PolishRadioLogo
                  stationId={activeNetRadioStation.id}
                  station={activeNetRadioStation}
                  className="w-full h-full"
                />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audio')}
                className="flex-1 min-w-0 text-left flex flex-col justify-center overflow-hidden"
              >
                <div
                  className="font-display font-bold truncate text-sm sm:text-base leading-snug"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {activeNetRadioStation.name}
                </div>
                <div
                  className="text-xs font-semibold mt-0.5 truncate leading-snug"
                  style={{
                    color: netRadioNowPlaying ? 'var(--sync-ink)' : 'var(--sync-ink-muted)',
                  }}
                >
                  {netRadioNowPlaying
                    ? netRadioNowPlaying.artist
                      ? `${netRadioNowPlaying.artist} – ${netRadioNowPlaying.title}`
                      : netRadioNowPlaying.title
                    : `${activeNetRadioStation.genre} · ${activeNetRadioStation.city}`}
                </div>
                <div
                  className="text-xs font-semibold mt-1 truncate tabular-nums leading-snug"
                  style={{
                    color:
                      netRadioStatus === 'error'
                        ? '#ef4444'
                        : netRadioStatus === 'playing' || netRadioStatus === 'connecting'
                          ? 'var(--sync-accent)'
                          : 'var(--sync-ink-muted)',
                  }}
                >
                  {netRadioStatus === 'connecting'
                    ? t.audio.netRadioConnecting
                    : netRadioStatus === 'playing'
                      ? t.audio.netRadioLive
                      : netRadioStatus === 'error'
                        ? t.audio.netRadioError
                        : t.audio.netRadioPaused}
                </div>
              </button>
            </div>
          ) : (
            <div
              ref={audioRowRef}
              className="flex items-center gap-3 min-w-0 min-h-[3.5rem] flex-1 overflow-hidden"
            >
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="sync-press rounded-xl overflow-hidden shrink-0 border shadow-sm"
                style={{
                  width: `${audioArtPx}px`,
                  height: `${audioArtPx}px`,
                  borderColor: 'var(--sync-border)',
                  backgroundColor: 'var(--sync-surface-subtle)',
                }}
              >
                <CoverArt track={currentTrack} />
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('audio')}
                className="flex-1 min-w-0 text-left flex flex-col justify-center overflow-hidden"
              >
                <div
                  className="font-display font-bold leading-snug truncate text-sm sm:text-base"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {currentTrack.title}
                </div>
                <div
                  className="font-medium mt-0.5 truncate text-xs leading-snug"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  {currentTrack.artist}
                </div>
                <div className="relative mt-2 flex items-center h-[6px] w-full">
                  <div
                    className="w-full h-[2.5px] rounded-full"
                    style={{ backgroundColor: 'var(--sync-progress-track)' }}
                  />
                  <TrackProgressBar />
                </div>
              </button>
            </div>
          )}

          {/* Tactile Transport Controls (joined flush glass strip in MY20 skins) */}
          <div
            className={`sync-my20-joined grid-cols-3 gap-2 pt-1 short:pt-0 shrink-0 ${nothingPlaying ? 'hidden' : 'grid'}`}
          >
            <button
              type="button"
              onClick={prevTrackOrStation}
              aria-label="Previous"
              className="sync-press flex items-center justify-center min-h-[2.5rem] rounded-lg border"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
                color: 'var(--sync-ink)',
              }}
            >
              {isMy20Skin ? <My20PrevIcon className="w-6 h-4" /> : <SkipBack className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className={`sync-press flex items-center justify-center min-h-[2.5rem] rounded-lg ${
                isMy20Skin ? 'border' : 'text-white'
              }`}
              style={
                isMy20Skin
                  ? {
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }
                  : { backgroundColor: 'var(--sync-accent)' }
              }
            >
              {isMy20Skin ? (
                isPlaying ? (
                  <My20PauseIcon className="w-4 h-4" />
                ) : (
                  <My20PlayIcon className="w-4 h-4" />
                )
              ) : isPlaying ? (
                <Pause className="w-5 h-5" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={nextTrackOrStation}
              aria-label="Next"
              className="sync-press flex items-center justify-center min-h-[2.5rem] rounded-lg border"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
                color: 'var(--sync-ink)',
              }}
            >
              {isMy20Skin ? <My20NextIcon className="w-6 h-4" /> : <SkipForward className="w-5 h-5" />}
            </button>
          </div>
        </section>

        {/* BOTTOM RIGHT: Phone Status & Pinned Android Apps Launcher Tile */}
        <section
          aria-label="Phone and Android quick apps"
          className={`sync-panel rounded-xl p-2.5 sm:p-3 short:p-2 flex flex-col gap-1.5 min-h-0 overflow-y-auto overscroll-contain touch-pan-y ${
            expandedAudioArt ? 'shrink-0 max-h-[46%]' : 'flex-1 short:flex-none short:max-h-[58%]'
          }`}
        >
          {/* Phone Header + Collapsible Quick Dial (hidden when Audio & Apps only mode is enabled) */}
          {!hidePhoneCard && (
            <div>
              <div
                className={`flex items-center justify-between gap-2 ${
                  contactsCollapsed ? 'mb-0' : 'mb-1.5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveTab('phone')}
                  className="flex items-center gap-1.5 min-w-0 hover:opacity-80"
                >
                  <Phone className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span
                    className="text-xs font-semibold truncate"
                    style={{ color: 'var(--sync-ink-muted)' }}
                  >
                    {connectedDevice
                      ? connectedDevice.battery >= 0
                        ? `${connectedDevice.name} · ${connectedDevice.battery}%`
                        : connectedDevice.name
                      : t.home.noPhoneConnected}
                  </span>
                </button>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTab('phone')}
                    className="text-xs font-semibold whitespace-nowrap hover:underline"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    {t.home.keypad}
                  </button>
                  {!activeCall && (
                    <button
                      type="button"
                      onClick={() =>
                        updateSettings({ homeContactsCollapsed: !settings.homeContactsCollapsed })
                      }
                      aria-expanded={!contactsCollapsed}
                      aria-label={
                        contactsCollapsed ? t.home.expandContacts : t.home.collapseContacts
                      }
                      title={contactsCollapsed ? t.home.expandContacts : t.home.collapseContacts}
                      className="sync-press flex items-center justify-center w-7 h-7 rounded-md border"
                      style={{
                        backgroundColor: 'var(--sync-surface-subtle)',
                        borderColor: 'var(--sync-border)',
                        color: 'var(--sync-ink-muted)',
                      }}
                    >
                      {contactsCollapsed ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronUp className="w-4 h-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {activeCall ? (
                <div
                  className="flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-lg border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate" style={{ color: 'var(--sync-ink)' }}>
                      {activeCall.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-success)' }}>
                      {t.home.activeCall}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={endCall}
                    className="sync-press px-3 min-h-[38px] rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--sync-danger)' }}
                  >
                    {t.home.endCall}
                  </button>
                </div>
              ) : !contactsCollapsed ? (
                quickDial
              ) : null}
            </div>
          )}

          {/* Hairline Divider + Android Head Unit Quick Launch Row */}
          <div className={showQuickSwitch ? 'flex items-stretch gap-1.5' : 'contents'}>
            {showQuickSwitch && (
              <div className="flex flex-col shrink-0 w-10" role="group">
                {(
                  [
                    { id: 'contacts', label: t.phone.favorites, Icon: Phone },
                    { id: 'apps', label: t.dock.apps, Icon: LayoutGrid },
                  ] as const
                ).map(({ id, label, Icon }, idx) => {
                  const active = settings.homeQuickTile === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateSettings({ homeQuickTile: id })}
                      aria-label={label}
                      aria-pressed={active}
                      className={`sync-press flex-1 min-h-[2.1rem] flex items-center justify-center border ${
                        idx === 0 ? 'rounded-t-lg' : 'rounded-b-lg -mt-px'
                      }`}
                      style={{
                        backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: active ? 'var(--sync-accent-ink)' : 'var(--sync-ink-muted)',
                      }}
                    >
                      <Icon className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            )}
            {showQuickContacts && <div className="flex-1 min-w-0 min-h-[4.5rem] flex">{quickDial}</div>}
          <div
            className={hideAppRow ? 'hidden' : hidePhoneCard ? 'flex-1 min-w-0' : 'pt-2 mt-1 short:pt-1.5 short:mt-0 border-t'}
            style={hidePhoneCard ? undefined : { borderColor: 'var(--sync-border)' }}
          >
            <div
              className="grid gap-1.5"
              style={{ gridTemplateColumns: `repeat(${Math.max(3, Math.min(5, pinnedApps.length))}, minmax(0, 1fr))` }}
            >
              {pinnedApps.length === 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('apps')}
                  className="sync-press col-span-full flex items-center justify-center gap-2 min-h-[3.25rem] rounded-lg border text-sm font-semibold"
                  style={musicChoiceStyle}
                >
                  <LayoutGrid className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                  <span>{t.home.allApps}</span>
                </button>
              )}
              {pinnedApps.map((app) => {
                const nativeIcon = getAppIconUrl(app.packageName);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      const windowed = app.module !== 'equalizer' && openInWindow(app.packageName);
                      if (!windowed) launchAndroidApp(app);
                    }}
                    className="sync-press flex flex-col items-center justify-center gap-1 py-1.5 px-1 min-h-[3.25rem] rounded-lg border"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                    }}
                  >
                    {nativeIcon ? (
                      <img
                        src={nativeIcon}
                        alt={app.name}
                        className="w-9 h-9 rounded-md object-contain"
                      />
                    ) : (
                      <span
                        className="flex items-center justify-center w-9 h-9 rounded-md text-white"
                        style={{ backgroundColor: app.accentColor }}
                      >
                        {renderShortcutIcon(app.iconKey)}
                      </span>
                    )}
                    <span
                      className="text-xs font-semibold truncate max-w-full"
                      style={{ color: 'var(--sync-ink)' }}
                    >
                      {app.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          </div>
        </section>
      </div>
    </div>
  );
};
