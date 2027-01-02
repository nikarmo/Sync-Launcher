import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveCall,
  AndroidAppItem,
  AppLanguage,
  AudioSource,
  BuiltinAppModule,
  CallRecord,
  ClimateState,
  Contact,
  IncomingCall,
  DockTabId,
  InternetRadioNowPlaying,
  InternetRadioStation,
  InternetRadioStatus,
  InternetRadioStream,
  LauncherSettings,
  MapDestination,
  MediaTrack,
  NavPOI,
  NavState,
  PairedDevice,
  RadioPreset,
  RouteSummary,
  SoundSettings,
  TabId,
  TripComputerState,
  UiScaleOption,
  UiFont,
} from '../types/launcher';
import { TRANSLATIONS, TranslationBundle } from '../i18n/translations';
import {
  AM_STATIONS,
  AUDIO_SOURCE_ORDER,
  DEFAULT_ANDROID_APPS,
  PHONE_QR_APP,
  DEFAULT_CLIMATE,
  DEFAULT_CONTACTS,
  DEFAULT_DEVICES,
  DEFAULT_MAP_CENTER,
  DEFAULT_POIS,
  DEFAULT_PRESETS,
  DEFAULT_RECENTS,
  DEFAULT_SETTINGS,
  DEFAULT_SOUND,
  DEFAULT_TRACKS,
  DEFAULT_VOLUME_MAX,
  DOCK_TAB_ORDER,
  FM_STATIONS,
} from '../data/defaults';
import {
  DEFAULT_NET_RADIO_PRESET_IDS,
  getPolishStationById,
  POLISH_RADIO_STATIONS,
  resolveStationStream,
} from '../data/polishRadioStations';
import { fetchPolishStationNowPlaying } from '../services/polishRadioMetadata';
import {
  adjustNativeAndroidVolume,
  clearNativeAndroidBrightnessOverride,
  dialViaNativeAndroid,
  endNativeCall,
  getInstalledNativeAndroidApps,
  answerNativeCall,
  controlNativeRadio,
  getNativeAppIcon,
  getNativeBluetoothDevices,
  isNativeBluetoothOn,
  getNativeCanbusClimate,
  getNativeCallLog,
  getNativeCellularStatus,
  getNativeContacts,
  getNativeDspPackage,
  getNativeMediaSession,
  getNativePhonePermissions,
  getNativeRadioState,
  getNativeSystemBrightness,
  getNativeSystemVolume,
  getNativeWifiStatus,
  hasNativeRadio,
  isRunningInAndroidApk,
  launchNativeAndroidPackage,
  NativeAndroidAppInfo,
  NativeBrightnessStatus,
  NativeCanbusClimate,
  NativeCellularStatus,
  NativeIncomingCall,
  NativeMediaSession,
  NativePhonePermissions,
  NativeRadioState,
  NativeWifiStatus,
  openNativeBluetoothSettings,
  openNativeDspEqualizer,
  openNativeMediaAccessSettings,
  openNativePhoneApp,
  openNativeWriteSettingsPermission,
  openNativeOverlayPermission,
  setNativeRadioResumeEnabled,
  shouldResumeNativeRadio,
  playNativeRadio,
  rejectNativeCall,
  requestNativePhonePermissions,
  seekNativeMediaTo,
  sendNativeMediaAction,
  setNativeMediaPackages,
  setNativeAndroidBrightness,
  setNativeAndroidVolume,
  setNativeVolumeQuietly,
  setNativeAndroidVolumeUiMode,
  setNativeCarPopups,
  setNativeDoorQuiet,
  setNativeAutoStartConfig,
  setNativeAutoSwitchCallToSpeaker,
  setNativeBackgroundGps,
  setNativeDarkMode,
  showNativeAndroidVolumeBar,
  skipNativeMediaQueueItem,
  toggleNativeAndroidMute,
  transferNativeCallAudioToSpeaker,
  triggerNativeAutoStartNow,
} from '../utils/androidBridge';
import { moveAppTo, sortAppsByName } from '../lib/appOrder';
import { isCarArrow } from '../lib/carArrow';
import { carWarnings } from '../lib/carWarnings';
import { useReportsBattery } from '../lib/carData';
import { headlightsWatch, useHeadlights } from '../lib/headlights';
import { autoUiScale, isShortLayout, MAX_UI_SCALE, MIN_UI_SCALE } from '../lib/screenScale';
import { forgetRouteOverview } from '../lib/routeOverview';
import { createTunnelWatch, findTunnels } from '../services/tunnel';
import { DEMO_SPEED_MS } from '../services/tunnelDemo';
import { addRecentPlace } from '../lib/recentPlaces';
import { useSpeedVolume } from '../hooks/useSpeedVolume';
import { TunnelDemoStage, useTunnelDemo } from '../hooks/useTunnelDemo';
import { CatalogAppEntry, findFmRadioApp, findProjectionApp, findSourcePackages, realAppTiles } from '../data/appCatalog';
import { fetchOpenMeteoWeather, LiveWeatherData } from '../services/openMeteo';
import {
  CarPosition,
  fetchRoadsNearby,
  matchRoad,
  nextOverspeedAlert,
  OverspeedAlertState,
  Road,
  ROADS_RADIUS_M,
} from '../services/speedLimit';
import {
  bearingDeg,
  haversineMeters,
  LatLng,
  nextWeatherAnchor,
  shouldQuerySpeedLimit,
} from '../lib/geo';
import { cloudDimmingDeg, isSunDown, sunAltitudeDeg, sunBrightness } from '../lib/sun';
import { loadLastPosition, loadSavedWeather, saveLastPosition, saveWeather } from '../lib/offlineStore';
import { GOOGLE_MAPS_API_KEY } from '../lib/mapsKey';
import { findContactByPhone } from '../lib/contacts';
import { isSameMediaSession } from '../lib/mediaSession';
import { RADIO_STALL_TIMEOUT_MS, radioRetryDelayMs } from '../lib/radioRetry';
import { startVisiblePoll } from '../lib/visiblePoll';

const STORAGE_KEY = 'sync3_headunit_state_v1';

interface PersistedSlice {
  settings: LauncherSettings;
  climate: ClimateState;
  sound: SoundSettings;
  presets: RadioPreset[];
  apps: AndroidAppItem[];
  /** The QR tile was offered once; a tile removed by the driver stays removed */
  qrTileAdded?: boolean;
  contacts: Contact[];
  dspBands: number[];
  netRadioStationId?: string;
  netRadioPresetIds?: string[];
  netRadioPreferredStreams?: Record<string, string>;
  customNetRadioStations?: InternetRadioStation[];
  lastAudioSource?: AudioSource;
}

function loadPersisted(): Partial<PersistedSlice> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Partial<PersistedSlice>;
  } catch {
    return {};
  }
}

/** Made-up contacts are for the browser preview; earlier versions also saved them on the head unit. */
function initialContacts(saved: Contact[] | undefined, inCar: boolean): Contact[] {
  if (!inCar) return saved ?? DEFAULT_CONTACTS;
  const demo = new Set(DEFAULT_CONTACTS.map((c) => `${c.id}|${c.phone}`));
  return (saved ?? []).filter((c) => !demo.has(`${c.id}|${c.phone}`));
}

function parseIsoMinutes(iso: string | null): number | null {
  if (!iso) return null;
  const match = iso.match(/T(\d{2}):(\d{2})/);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export interface NativeMediaHistoryEntry {
  id: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  appName: string;
  packageName: string;
}

interface LauncherContextValue {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  /** A tap on the bottom bar: a screen of the launcher or the Android Auto app */
  openDockTab: (id: DockTabId) => void;
  isDark: boolean;
  /** In the automatic mode only until the next sunrise or sunset */
  toggleTheme: () => void;
  /** What happens now in the demo of the tunnel; null without a demo */
  tunnelDemoStage: TunnelDemoStage | null;
  canStartTunnelDemo: boolean;
  startTunnelDemo: () => void;
  stopTunnelDemo: () => void;

  // Settings & i18n
  lang: AppLanguage;
  t: TranslationBundle;
  settings: LauncherSettings;
  effectiveUiScalePercent: number;
  /** Little height is left between the bars, see isShortLayout */
  shortLayout: boolean;
  effectiveBrightness: number;
  systemBrightness: NativeBrightnessStatus | null;
  openAndroidWriteSettings: () => void;
  updateSettings: (patch: Partial<LauncherSettings>) => void;
  toggleDockTabVisible: (tab: DockTabId) => void;
  resetAllDefaults: () => void;

  // Volume & Overlays
  volume: number;
  volumeMax: number;
  muted: boolean;
  volumeOverlayVisible: boolean;
  adjustVolume: (delta: number) => void;
  setVolumeDirect: (val: number) => void;
  toggleMute: () => void;
  calmScreen: boolean;
  setCalmScreen: (val: boolean) => void;
  activeAppModal: BuiltinAppModule | null;
  setActiveAppModal: (mod: BuiltinAppModule | null) => void;
  launchAndroidApp: (app: AndroidAppItem) => void;

  // Audio
  audioSource: AudioSource;
  setAudioSource: (src: AudioSource) => void;
  toggleAudioSourceEnabled: (src: AudioSource) => void;
  /** Sources that really work here; FM only when the head unit has a radio app to open */
  availableAudioSources: AudioSource[];
  openOverlayPermission: () => void;
  /** Climate joins the dock once the car has reported any climate data or the user turns it on */
  availableDockTabs: DockTabId[];
  /** In the car: a media source is selected, but no app is playing or paused */
  nothingPlaying: boolean;
  isPlaying: boolean;
  togglePlay: () => void;
  tracks: MediaTrack[];
  currentTrackIndex: number;
  currentTrack: MediaTrack;
  seekTrack: (sec: number) => void;
  nextTrackOrStation: () => void;
  prevTrackOrStation: () => void;
  selectTrack: (index: number) => void;
  fmFreq: number;
  amFreq: number;
  tuneFm: (freq: number) => void;
  tuneAm: (freq: number) => void;
  presets: RadioPreset[];
  saveCurrentToPreset: (slot: number) => void;
  stationInfo: { callsign: string; genre: string; song: string };
  netRadioStations: InternetRadioStation[];
  activeNetRadioStation: InternetRadioStation;
  activeNetRadioStream: InternetRadioStream;
  netRadioPreferredStreams: Record<string, string>;
  netRadioPresetIds: string[];
  netRadioStatus: InternetRadioStatus;
  netRadioNowPlaying: InternetRadioNowPlaying | null;
  getNetRadioStationById: (stationId: string) => InternetRadioStation;
  tuneNetRadio: (stationId: string) => void;
  addCustomNetRadioStation: (station: InternetRadioStation, tuneImmediately?: boolean) => void;
  removeCustomNetRadioStation: (stationId: string) => void;
  selectNetRadioStream: (stationId: string, streamId: string | null) => void;
  saveCurrentNetRadioPreset: (slotIndex: number) => void;
  shuffle: boolean;
  setShuffle: (v: boolean) => void;
  repeat: boolean;
  setRepeat: (v: boolean) => void;
  sound: SoundSettings;
  updateSound: (patch: Partial<SoundSettings>) => void;
  dspBands: number[];
  setDspBand: (index: number, val: number) => void;
  applyDspPreset: (bands: number[]) => void;
  nativeDspPackage: string;
  openNativeDspEq: () => boolean;
  runAutoStartNow: () => boolean;
  toggleAutoStartPackage: (pkg: string) => void;

  // Climate
  climate: ClimateState;
  /** Values actually received from the car over CAN; null until the first one arrives */
  carClimate: NativeCanbusClimate | null;
  /** From the sensor of the car, or from the forecast until the car tells it */
  outsideTempF: number;
  updateClimate: (patch: Partial<ClimateState>) => void;
  adjustTemp: (zone: 'driver' | 'passenger', delta: number) => void;

  // Phone & Connectivity
  isAndroidApk: boolean;
  phonePermissions: NativePhonePermissions;
  wifiStatus: NativeWifiStatus;
  cellularStatus: NativeCellularStatus;
  nativeMedia: NativeMediaSession | null;
  nativeMediaHistory: NativeMediaHistoryEntry[];
  skipNativeQueueItem: (queueId: string) => void;
  openActiveMediaApp: () => void;
  openAndroidMediaAccessSettings: () => void;
  syncNativePhoneData: () => void;
  requestAndroidPhonePermissions: () => void;
  openAndroidBluetoothSettings: () => void;
  openAndroidPhoneApp: () => void;
  devices: PairedDevice[];
  connectedDevice: PairedDevice | null;
  isBluetoothOn: boolean;
  connectDevice: (id: string) => void;
  contacts: Contact[];
  toggleFavoriteContact: (id: string) => void;
  recents: CallRecord[];
  activeCall: ActiveCall | null;
  incomingCall: IncomingCall | null;
  answerCall: () => void;
  rejectCall: () => void;
  dismissIncomingCall: () => void;
  startCall: (name: string, phone: string) => void;
  endCall: () => void;
  toggleCallFlag: (flag: 'muted' | 'onHold' | 'privacyHandset') => void;
  transferCallToPhoneSpeaker: () => boolean;

  // Navigation & Trip Computer
  pois: NavPOI[];
  resetTrip: () => void;
  updateNav: (patch: Partial<NavState>) => void;
  startRouteTo: (poi: NavPOI) => void;
  setMapDestination: (dest: MapDestination | null) => void;
  setRouteSummary: (summary: RouteSummary | null) => void;
  cancelRoute: () => void;
  requestRealGps: () => void;
  saveQuickPlace: (slot: 'home' | 'work', dest: MapDestination | null) => void;
  startQuickPlaceRoute: (slot: 'home' | 'work') => boolean;

  // Live Open-Meteo Weather
  weather: LiveWeatherData | null;
  weatherLoading: boolean;
  weatherError: string | null;
  refreshWeather: () => void;
  setWeatherCity: (name: string, lat: number, lng: number) => void;
  useGpsForWeather: () => void;

  // Android Apps
  apps: AndroidAppItem[];
  installedNativeApps: NativeAndroidAppInfo[];
  getAppIconUrl: (packageName: string) => string;
  refreshInstalledApps: () => void;
  togglePinApp: (id: string) => void;
  addAppFromList: (entry: CatalogAppEntry) => void;
  addCustomApp: (name: string, packageName: string, category: AndroidAppItem['category'], module: BuiltinAppModule) => void;
  removeApp: (id: string) => void;
  /** Puts an app in the place of another one, here and among the icons on Home */
  moveApp: (id: string, placeOfId: string) => void;
  sortApps: () => void;

  // Helpers
  formatTemp: (tempF: number) => string;
  formatWeatherTemp: (tempF: number) => string;
  formatSpeed: (mph: number) => { value: number; unit: string };
  formatDistance: (miles: number) => string;
  playClickTone: () => void;
}

const LauncherContext = createContext<LauncherContextValue | null>(null);

// Values that change on their own while driving live in separate contexts, so a clock tick,
// GPS fix or playback position only re-renders the components that show it.
const ClockContext = createContext<Date | null>(null);
const NavContext = createContext<{ nav: NavState; trip: TripComputerState } | null>(null);
const PlaybackPositionContext = createContext<number>(0);

const CAR_CLIMATE_SEEN_KEY = 'sync3_car_climate_seen';

const readInstalledApps = () =>
  getInstalledNativeAndroidApps().sort((a, b) => a.name.localeCompare(b.name));

/** Reading an icon blocks the page for a moment, and a phone has hundreds of them. */
const ICON_SLICE_MS = 12;
const ICON_PAUSE_MS = 24;
/** When to look at the brightness after the headlights changed: the head unit sets its own then */
const HEADLIGHTS_CHECKS_MS = [700, 2500];
const ICON_BATCH = 24;

function applyRootTheme(
  isDark: boolean,
  skin: string,
  font: UiFont,
  brightText: boolean,
  lang: AppLanguage,
  uiScalePercent: number,
  shortLayout: boolean
) {
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.setAttribute('data-skin', skin);
  root.setAttribute('data-font', font);
  root.toggleAttribute('data-bright-text', brightText);
  root.toggleAttribute('data-short', shortLayout);
  root.lang = lang;
  root.style.fontSize = `${(16 * (uiScalePercent / 100)).toFixed(2)}px`;
}

/** The launcher has no access to the FM/AM tuner, so in the car another app plays those. */
const playableSources = (isAndroidApk: boolean): AudioSource[] =>
  isAndroidApk ? AUDIO_SOURCE_ORDER.filter((src) => src !== 'fm' && src !== 'am') : AUDIO_SOURCE_ORDER;

const SPOTIFY_PACKAGES = ['com.spotify.music', 'com.spotify.lite'];
const ANY_APP: string[] = [];

/** The driver may have chosen the weather of another city */
const MAX_CLOUDS_DISTANCE_M = 50000;
/** Underground the phone still guesses its place from masts and Wi-Fi, but only roughly. */
const MAX_TUNNEL_ACCURACY_M = 50;
/** A demo must not hide the real road from the driver. */
const MAX_DEMO_SPEED_MPH = 5;

export const LauncherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersisted(), []);
  const isAndroidApk = useMemo(() => isRunningInAndroidApk(), []);
  // Radio may already be playing when Android rebuilds this page
  const nativeRadioAtStart = useMemo<NativeRadioState | null>(() => {
    const state = hasNativeRadio() ? getNativeRadioState() : null;
    return state && state.stationId && state.status !== 'idle' ? state : null;
  }, []);

  const [activeTab, setActiveTabRaw] = useState<TabId>('home');
  // Minute resolution: `now` keeps its identity until the displayed minute changes
  const [now, setNow] = useState<Date>(() => new Date());

  const [settings, setSettings] = useState<LauncherSettings>(() => {
    let previewDefault = persisted.settings?.preview1024x600 ?? DEFAULT_SETTINGS.preview1024x600;
    try {
      const migratedKey = 'sync3_preview_1024_default_v1';
      if (!localStorage.getItem(migratedKey)) {
        previewDefault = true;
        localStorage.setItem(migratedKey, '1');
      }
    } catch {
      // Ignore storage access errors
    }
    return {
      ...DEFAULT_SETTINGS,
      ...(persisted.settings ?? {}),
      preview1024x600: previewDefault,
      weatherLocation: {
        ...DEFAULT_SETTINGS.weatherLocation,
        ...(persisted.settings?.weatherLocation ?? {}),
      },
      savedPlaces: {
        ...DEFAULT_SETTINGS.savedPlaces,
        ...(persisted.settings?.savedPlaces ?? {}),
      },
      recentPlaces: persisted.settings?.recentPlaces ?? [],
      adaptiveTempLine: persisted.settings?.adaptiveTempLine ?? DEFAULT_SETTINGS.adaptiveTempLine,
      showClimateTemps: persisted.settings?.showClimateTemps ?? DEFAULT_SETTINGS.showClimateTemps,
      showClimateTab: persisted.settings?.showClimateTab ?? DEFAULT_SETTINGS.showClimateTab,
      speedLimitMode: persisted.settings?.speedLimitMode ?? DEFAULT_SETTINGS.speedLimitMode,
      // The button on the top bar used to turn the automatic mode off for good
      themeMode:
        persisted.settings?.tunnelDim === undefined
          ? 'auto'
          : persisted.settings.themeMode ?? DEFAULT_SETTINGS.themeMode,
      tunnelDim: persisted.settings?.tunnelDim ?? DEFAULT_SETTINGS.tunnelDim,
      darkAndroid: persisted.settings?.darkAndroid ?? DEFAULT_SETTINGS.darkAndroid,
      voiceGuidance: persisted.settings?.voiceGuidance ?? DEFAULT_SETTINGS.voiceGuidance,
      brightnessMode: persisted.settings?.brightnessMode ?? DEFAULT_SETTINGS.brightnessMode,
      brightnessController:
        persisted.settings?.brightnessController === 'system'
          ? 'system'
          : DEFAULT_SETTINGS.brightnessController,
      dayBrightness: persisted.settings?.dayBrightness ?? DEFAULT_SETTINGS.dayBrightness,
      nightBrightness: persisted.settings?.nightBrightness ?? DEFAULT_SETTINGS.nightBrightness,
      iconStyle: persisted.settings?.iconStyle ?? DEFAULT_SETTINGS.iconStyle,
      dockSlideAnimation:
        persisted.settings?.dockSlideAnimation ?? DEFAULT_SETTINGS.dockSlideAnimation,
      dockSlideDurationMs:
        typeof persisted.settings?.dockSlideDurationMs === 'number' &&
        Number.isFinite(persisted.settings.dockSlideDurationMs)
          ? Math.max(140, Math.min(1000, Math.round(persisted.settings.dockSlideDurationMs)))
          : DEFAULT_SETTINGS.dockSlideDurationMs,
      homeContactsCollapsed:
        persisted.settings?.homeContactsCollapsed ?? DEFAULT_SETTINGS.homeContactsCollapsed,
      mapProvider: GOOGLE_MAPS_API_KEY
        ? persisted.settings?.mapProvider ?? DEFAULT_SETTINGS.mapProvider
        : 'osm',
      volumeControlMode:
        persisted.settings?.volumeControlMode === 'system'
          ? 'system'
          : DEFAULT_SETTINGS.volumeControlMode,
      uiScale:
        persisted.settings?.uiScale === 'auto'
          ? 'auto'
          : typeof persisted.settings?.uiScale === 'number' &&
              Number.isFinite(persisted.settings.uiScale)
            ? Math.max(MIN_UI_SCALE, Math.min(MAX_UI_SCALE, Math.round(persisted.settings.uiScale)))
            : DEFAULT_SETTINGS.uiScale,
      enabledAudioSources: (() => {
        const merged: Record<AudioSource, boolean> = {
          ...DEFAULT_SETTINGS.enabledAudioSources,
          ...(persisted.settings?.enabledAudioSources ?? {}),
        };
        if (!playableSources(isAndroidApk).some((src) => merged[src])) {
          merged.media = true;
        }
        return merged;
      })(),
      visibleDockTabs: (() => {
        const merged: Record<DockTabId, boolean> = {
          ...DEFAULT_SETTINGS.visibleDockTabs,
          ...(persisted.settings?.visibleDockTabs ?? {}),
          settings: true,
        };
        return merged;
      })(),
      homeHidePhoneCard:
        persisted.settings?.homeHidePhoneCard ?? DEFAULT_SETTINGS.homeHidePhoneCard,
      homeQuickTile: persisted.settings?.homeQuickTile ?? DEFAULT_SETTINGS.homeQuickTile,
      homeAppsInWindow:
        persisted.settings?.homeAppsInWindow ?? DEFAULT_SETTINGS.homeAppsInWindow,
      hideTopBarBesideWindow:
        persisted.settings?.hideTopBarBesideWindow ?? DEFAULT_SETTINGS.hideTopBarBesideWindow,
      projectionKind: persisted.settings?.projectionKind ?? DEFAULT_SETTINGS.projectionKind,
      appTiles: { ...DEFAULT_SETTINGS.appTiles, ...persisted.settings?.appTiles },
      appsOpenAs: persisted.settings?.appsOpenAs ?? DEFAULT_SETTINGS.appsOpenAs,
      appWindowSide: persisted.settings?.appWindowSide ?? DEFAULT_SETTINGS.appWindowSide,
      mapView: persisted.settings?.mapView ?? DEFAULT_SETTINGS.mapView,
      topBarFeelsLike: persisted.settings?.topBarFeelsLike ?? DEFAULT_SETTINGS.topBarFeelsLike,
      dayMap: persisted.settings?.dayMap ?? DEFAULT_SETTINGS.dayMap,
      carArrow: isCarArrow(persisted.settings?.carArrow)
        ? persisted.settings.carArrow
        : DEFAULT_SETTINGS.carArrow,
      nightMap: persisted.settings?.nightMap ?? DEFAULT_SETTINGS.nightMap,
      autoSwitchCallToSpeaker:
        persisted.settings?.autoSwitchCallToSpeaker ?? DEFAULT_SETTINGS.autoSwitchCallToSpeaker,
      autoStartEnabled:
        persisted.settings?.autoStartEnabled ?? DEFAULT_SETTINGS.autoStartEnabled,
      autoStartPackages: Array.isArray(persisted.settings?.autoStartPackages)
        ? persisted.settings.autoStartPackages.filter((p): p is string => typeof p === 'string' && p.trim().length > 0).slice(0, 6)
        : DEFAULT_SETTINGS.autoStartPackages,
      autoStartReturnToLauncher:
        persisted.settings?.autoStartReturnToLauncher ?? DEFAULT_SETTINGS.autoStartReturnToLauncher,
      autoStartReturnDelaySec:
        typeof persisted.settings?.autoStartReturnDelaySec === 'number' &&
        Number.isFinite(persisted.settings.autoStartReturnDelaySec)
          ? Math.max(1, Math.min(20, Math.round(persisted.settings.autoStartReturnDelaySec)))
          : DEFAULT_SETTINGS.autoStartReturnDelaySec,
      autoStartResumeMedia:
        persisted.settings?.autoStartResumeMedia ?? DEFAULT_SETTINGS.autoStartResumeMedia,
    };
  });
  const [climate, setClimate] = useState<ClimateState>({
    ...DEFAULT_CLIMATE,
    ...(persisted.climate ?? {}),
  });
  const [carClimate, setCarClimate] = useState<NativeCanbusClimate | null>(null);
  const [carOutsideTempF, setCarOutsideTempF] = useState<number | null>(null);
  const [carReportsClimate, setCarReportsClimate] = useState<boolean>(
    () => !isAndroidApk || localStorage.getItem(CAR_CLIMATE_SEEN_KEY) === '1'
  );
  useEffect(() => {
    if (!carClimate || !isAndroidApk) return;
    setCarReportsClimate(true);
    localStorage.setItem(CAR_CLIMATE_SEEN_KEY, '1');
  }, [carClimate, isAndroidApk]);
  const [installedNativeApps, setInstalledNativeApps] = useState<NativeAndroidAppInfo[]>(() =>
    isAndroidApk ? readInstalledApps() : []
  );
  const projectionApp = useMemo(() => findProjectionApp(installedNativeApps), [installedNativeApps]);
  const availableDockTabs = useMemo(
    () =>
      DOCK_TAB_ORDER.filter(
        (id) =>
          (id !== 'climate' || carReportsClimate || settings.showClimateTab) &&
          (id !== 'projection' || projectionApp !== null)
      ),
    [carReportsClimate, settings.showClimateTab, projectionApp]
  );
  const [sound, setSound] = useState<SoundSettings>({
    ...DEFAULT_SOUND,
    ...(persisted.sound ?? {}),
  });
  const [presets, setPresets] = useState<RadioPreset[]>(persisted.presets ?? DEFAULT_PRESETS);
  const [apps, setApps] = useState<AndroidAppItem[]>(() => {
    if (!persisted.apps) return DEFAULT_ANDROID_APPS;
    // Drop the former rear camera tile, which only showed a static picture
    const saved = persisted.apps.filter((a) => (a.module as string) !== 'reverse-cam');
    return persisted.qrTileAdded ? saved : [...saved, PHONE_QR_APP];
  });
  const fmRadioApp = useMemo(() => findFmRadioApp(installedNativeApps), [installedNativeApps]);
  const youtubePackages = useMemo(
    () => findSourcePackages('youtube', installedNativeApps),
    [installedNativeApps]
  );
  const ytMusicPackages = useMemo(
    () => findSourcePackages('ytmusic', installedNativeApps),
    [installedNativeApps]
  );
  /** Music that the phone plays through Android Auto or CarPlay */
  const projectionPackages = useMemo(
    () => (projectionApp ? [projectionApp.packageName] : []),
    [projectionApp]
  );
  const playableAudioSources = useMemo(
    () =>
      playableSources(isAndroidApk).filter(
        (src) =>
          !isAndroidApk ||
          ((src !== 'youtube' || youtubePackages.length > 0) &&
            (src !== 'ytmusic' || ytMusicPackages.length > 0) &&
            (src !== 'projection' || projectionPackages.length > 0))
      ),
    [isAndroidApk, youtubePackages, ytMusicPackages, projectionPackages]
  );
  const availableAudioSources = useMemo(
    () => (fmRadioApp ? ['fm' as AudioSource, ...playableAudioSources] : playableAudioSources),
    [fmRadioApp, playableAudioSources]
  );
  const [nativeAppIcons, setNativeAppIcons] = useState<Record<string, string>>(() => {
    // The Home tiles need theirs in the very first picture; the rest follows in the background
    if (!isAndroidApk) return {};
    const packages = apps.filter((app) => app.pinnedToHome).map((app) => app.packageName);
    return Object.fromEntries(packages.filter(Boolean).map((pkg) => [pkg, getNativeAppIcon(pkg)]));
  });
  const [contacts, setContacts] = useState<Contact[]>(() =>
    initialContacts(persisted.contacts, isAndroidApk)
  );
  const [dspBands, setDspBands] = useState<number[]>(
    persisted.dspBands ?? [2, 3, 1, 0, -1, 0, 2, 3, 2, 1]
  );

  // Volume & overlays
  // Read at once, so that the first picture shows no made-up values
  const [nativeVolumeAtStart] = useState(() => (isAndroidApk ? getNativeSystemVolume() : null));
  const [volume, setVolume] = useState<number>(nativeVolumeAtStart?.level ?? 14);
  const [volumeMax, setVolumeMax] = useState(nativeVolumeAtStart?.max ?? DEFAULT_VOLUME_MAX);
  const [muted, setMuted] = useState<boolean>(nativeVolumeAtStart?.muted ?? false);
  const [volumeOverlayVisible, setVolumeOverlayVisible] = useState<boolean>(false);
  const volumeTimerRef = useRef<number | null>(null);
  const [calmScreen, setCalmScreen] = useState<boolean>(false);
  const [activeAppModal, setActiveAppModal] = useState<BuiltinAppModule | null>(null);

  // Audio state
  const [customNetRadioStations, setCustomNetRadioStations] = useState<InternetRadioStation[]>(() =>
    Array.isArray(persisted.customNetRadioStations)
      ? persisted.customNetRadioStations.filter(
          (st) => st && typeof st.id === 'string' && Array.isArray(st.streams) && st.streams.length > 0
        )
      : []
  );

  const [audioSource, setAudioSource] = useState<AudioSource>(() => {
    if (nativeRadioAtStart) return 'netradio';
    // Spotify used to show whichever app played, which is a source of its own now
    const isOldSpotify =
      persisted.lastAudioSource === 'spotify' &&
      persisted.settings?.enabledAudioSources?.media === undefined;
    const saved = isOldSpotify ? 'media' : persisted.lastAudioSource;
    const playable = playableAudioSources;
    if (saved && playable.includes(saved) && settings.enabledAudioSources[saved] !== false) {
      return saved;
    }
    return settings.enabledAudioSources.media
      ? 'media'
      : playable.find((src) => settings.enabledAudioSources[src]) ?? 'media';
  });
  /** Apps the chosen source may show and control; empty for whichever plays now */
  const sourcePackages =
    audioSource === 'spotify'
      ? SPOTIFY_PACKAGES
      : audioSource === 'youtube'
        ? youtubePackages
        : audioSource === 'ytmusic'
          ? ytMusicPackages
          : audioSource === 'projection'
            ? projectionPackages
            : ANY_APP;
  const sourceAppPackage = sourcePackages[0] ?? '';
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [trackElapsedSec, setTrackElapsedSec] = useState<number>(74);
  const [fmFreq, setFmFreq] = useState<number>(101.1);
  const [amFreq, setAmFreq] = useState<number>(760);

  const initialAllStations = useMemo(
    () => [...POLISH_RADIO_STATIONS, ...customNetRadioStations],
    [customNetRadioStations]
  );

  const allNetRadioStationsRef = useRef(initialAllStations);
  allNetRadioStationsRef.current = initialAllStations;
  const audioSourceRef = useRef(audioSource);
  audioSourceRef.current = audioSource;

  const [netRadioStationId, setNetRadioStationId] = useState<string>(() => {
    const id = nativeRadioAtStart?.stationId ?? persisted.netRadioStationId ?? 'rmf-fm';
    const found =
      POLISH_RADIO_STATIONS.find((s) => s.id === id) ??
      (Array.isArray(persisted.customNetRadioStations)
        ? persisted.customNetRadioStations.find((s) => s && s.id === id)
        : undefined);
    return found ? found.id : getPolishStationById(id).id;
  });
  const [netRadioPresetIds, setNetRadioPresetIds] = useState<string[]>(() => {
    const saved = persisted.netRadioPresetIds;
    if (Array.isArray(saved) && saved.length === 6) {
      const customList = Array.isArray(persisted.customNetRadioStations)
        ? persisted.customNetRadioStations
        : [];
      return saved.map((id) => {
        const match =
          POLISH_RADIO_STATIONS.find((s) => s.id === id) ??
          customList.find((s) => s && s.id === id);
        return match ? match.id : getPolishStationById(id).id;
      });
    }
    return DEFAULT_NET_RADIO_PRESET_IDS;
  });
  const [netRadioPreferredStreams, setNetRadioPreferredStreams] = useState<Record<string, string>>(
    () =>
      persisted.netRadioPreferredStreams && typeof persisted.netRadioPreferredStreams === 'object'
        ? persisted.netRadioPreferredStreams
        : {}
  );
  const [activeNetRadioStreamId, setActiveNetRadioStreamId] = useState<string>(() => {
    const id = nativeRadioAtStart?.stationId ?? persisted.netRadioStationId ?? 'rmf-fm';
    const st =
      POLISH_RADIO_STATIONS.find((s) => s.id === id) ??
      (Array.isArray(persisted.customNetRadioStations)
        ? persisted.customNetRadioStations.find((s) => s && s.id === id)
        : undefined) ??
      getPolishStationById(id);
    const pref = persisted.netRadioPreferredStreams?.[st.id];
    return resolveStationStream(st, pref).id;
  });
  const [netRadioStatus, setNetRadioStatus] = useState<InternetRadioStatus>(
    nativeRadioAtStart?.status ?? 'idle'
  );
  const [netRadioNowPlaying, setNetRadioNowPlaying] = useState<InternetRadioNowPlaying | null>(null);
  const netAudioRef = useRef<HTMLAudioElement | null>(null);
  const netRadioAttemptRef = useRef<number>(0);
  const netRadioStationRef = useRef<InternetRadioStation>(
    initialAllStations.find((s) => s.id === netRadioStationId) ?? getPolishStationById(netRadioStationId)
  );
  const netRadioPreferredStreamsRef = useRef<Record<string, string>>(netRadioPreferredStreams);
  const radioResumeCheckedRef = useRef<boolean>(false);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeat, setRepeat] = useState<boolean>(false);

  // Phone state
  const nativeDspPackage = useMemo(
    () => (isAndroidApk ? getNativeDspPackage() : ''),
    [isAndroidApk]
  );
  const [phonePermissions, setPhonePermissions] = useState<NativePhonePermissions>(getNativePhonePermissions);
  const [nativeWifiStatus, setNativeWifiStatus] = useState<NativeWifiStatus | null>(() =>
    isAndroidApk ? getNativeWifiStatus() : null
  );
  const [nativeCellularStatus, setNativeCellularStatus] = useState<NativeCellularStatus | null>(
    () => (isAndroidApk ? getNativeCellularStatus() : null)
  );
  const [mediaSession, setNativeMedia] = useState<NativeMediaSession | null>(() => {
    if (!isAndroidApk) return null;
    setNativeMediaPackages(sourcePackages);
    return getNativeMediaSession();
  });
  const [nativeMediaPositionSec, setNativeMediaPositionSec] = useState<number>(0);
  const [nativeMediaHistory, setNativeMediaHistory] = useState<NativeMediaHistoryEntry[]>([]);
  const [systemBrightness, setSystemBrightness] = useState<NativeBrightnessStatus | null>(null);
  const [devices, setDevices] = useState<PairedDevice[]>(isAndroidApk ? [] : DEFAULT_DEVICES);
  const [isBluetoothOn, setIsBluetoothOn] = useState(!isAndroidApk);
  const [recents, setRecents] = useState<CallRecord[]>(isAndroidApk ? [] : DEFAULT_RECENTS);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

  // Navigation state
  const [nav, setNav] = useState<NavState>({
    carX: 520,
    carY: 520,
    headingDeg: 0,
    speedMph: isAndroidApk ? 0 : 38,
    currentStreet: isAndroidApk ? '' : 'Woodward Ave N',
    zoom: 1.15,
    mapZoom: 14,
    mapCenter: (isAndroidApk && loadLastPosition()) || DEFAULT_MAP_CENTER,
    drivingSim: !isAndroidApk, // demo drive in the browser preview only
    activeDestination: null,
    activeMapDestination: null,
    routeSummary: null,
    routeProgress: 0,
    gpsCoords: null,
    speedLimit: isAndroidApk ? null : { limitKmh: 50, roadName: '', isEstimated: true },
  });

  // GPS Trip Computer state & refs for speed smoothing / Haversine accumulation
  const [trip, setTrip] = useState<TripComputerState>(() => ({
    distanceMeters: 0,
    startedAt: Date.now(),
    movingSeconds: 0,
    maxSpeedMph: 0,
    liveGpsActive: false,
  }));
  const lastGpsFixRef = useRef<{ lat: number; lon: number; timestamp: number } | null>(null);
  const smoothedSpeedMphRef = useRef<number>(0);
  const carHeadingRef = useRef<number | null>(null);
  /** How far the clock is from the time given by GPS */
  const clockErrorMsRef = useRef(0);
  const nearbyRoadsRef = useRef<{ center: LatLng; roads: Road[]; tunnels: Road[] } | null>(null);
  const gpsAccuracyRef = useRef(Infinity);
  const [inTunnel, setInTunnel] = useState(false);
  const [tunnelWatch] = useState(() => createTunnelWatch(setInTunnel));
  const matchedRoadIdRef = useRef<number | null>(null);
  const lastSpeedLimitQueryRef = useRef<(LatLng & { ts: number; ok: boolean }) | null>(null);
  const speedLimitRequestRef = useRef<AbortController | null>(null);

  // Live Open-Meteo weather state
  const [weather, setWeather] = useState<LiveWeatherData | null>(loadSavedWeather);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherRefreshNonce, setWeatherRefreshNonce] = useState<number>(0);

  // Web Audio gentle click feedback
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playClickTone = useCallback(() => {
    if (!settings.touchBeep) return;
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(680, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.045);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.055);
    } catch {
      // Audio context unavailable
    }
  }, [settings.touchBeep]);

  /** Two clear beeps, noticeable over the radio. */
  const playOverspeedTone = useCallback(() => {
    try {
      const ctx = (audioCtxRef.current ??= new AudioContext());
      if (ctx.state === 'suspended') void ctx.resume();
      for (const offset of [0, 0.22]) {
        const start = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = 988;
        gain.gain.setValueAtTime(0.35, start);
        gain.gain.setValueAtTime(0.35, start + 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.16);
      }
    } catch {
      // Audio context unavailable
    }
  }, []);

  const setActiveTab = useCallback(
    (tab: TabId) => {
      playClickTone();
      setActiveTabRaw(tab);
      setActiveAppModal(null);
    },
    [playClickTone]
  );

  const openDockTab = useCallback(
    (id: DockTabId) => {
      if (id !== 'projection') {
        setActiveTab(id);
        return;
      }
      playClickTone();
      if (projectionApp) launchNativeAndroidPackage(projectionApp.packageName);
    },
    [playClickTone, projectionApp, setActiveTab]
  );

  // Home pressed while the launcher is already in front
  useEffect(() => {
    const goHome = () => {
      setActiveTabRaw('home');
      setActiveAppModal(null);
    };
    window.addEventListener('sync3-android-home', goHome);
    return () => window.removeEventListener('sync3-android-home', goHome);
  }, []);

  // Clock tick
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = new Date();
      setNow((prev) =>
        Math.floor(prev.getTime() / 60000) === Math.floor(next.getTime() / 60000) ? prev : next
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const followsSun = settings.themeMode === 'sun';
  const isAutoTheme = followsSun || settings.themeMode === 'auto';
  const { lat: sunLat, lng: sunLng } = nav.mapCenter;
  /** Lower than the real one under clouds */
  const sunAltitude = useMemo(() => {
    const timeMs = now.getTime() + clockErrorMsRef.current;
    const isForecastHere =
      weather && haversineMeters(weather.lat, weather.lng, sunLat, sunLng) < MAX_CLOUDS_DISTANCE_M;
    return (
      sunAltitudeDeg({ lat: sunLat, lng: sunLng }, timeMs) -
      (isForecastHere ? cloudDimmingDeg(weather.clouds, timeMs) : 0)
    );
  }, [now, sunLat, sunLng, weather]);

  // Theme computation & DOM class sync (Auto mode uses GPS Sunrise/Sunset from Open-Meteo)
  const isNight = useMemo(() => {
    if (followsSun) return isSunDown(sunAltitude);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const sunriseMin = parseIsoMinutes(weather?.sunriseIso ?? null);
    const sunsetMin = parseIsoMinutes(weather?.sunsetIso ?? null);
    if (sunriseMin !== null && sunsetMin !== null) {
      return nowMin < sunriseMin || nowMin >= sunsetMin;
    }
    if (weather?.current) {
      return !weather.current.isDay;
    }
    const hr = now.getHours();
    return hr < 7 || hr >= 19;
  }, [now, weather, followsSun, sunAltitude]);

  /** What the driver chose with the button on the top bar in the automatic mode */
  const [darkOverride, setDarkOverride] = useState<boolean | null>(null);
  useEffect(() => setDarkOverride(null), [isNight, settings.themeMode]);
  useEffect(() => {
    // Light chosen in one tunnel by day must not keep the next one light
    if (!inTunnel) setDarkOverride((chosen) => (chosen === isNight ? null : chosen));
  }, [inTunnel, isNight]);
  const { demo, start: startDemo, stop: stopDemo } = useTunnelDemo(() => setActiveTabRaw('settings'));
  const themeIsDark =
    isAutoTheme
      ? darkOverride ?? (isNight || (inTunnel && settings.tunnelDim))
      : settings.themeMode === 'night';
  const isDark = demo ? demo.inTunnel : themeIsDark;
  useEffect(() => {
    if (settings.darkAndroid) setNativeDarkMode(themeIsDark);
  }, [settings.darkAndroid, themeIsDark]);

  const lang: AppLanguage = settings.language === 'en' ? 'en' : 'pl';
  const t = useMemo(() => TRANSLATIONS[lang], [lang]);
  /** ZLink's music is known to the driver under the name of its button */
  const nativeMedia = useMemo(
    () =>
      mediaSession && mediaSession.packageName === projectionApp?.packageName
        ? { ...mediaSession, appName: t.dock[settings.projectionKind === 'carplay' ? 'carplay' : 'projection'] }
        : mediaSession,
    [mediaSession, projectionApp, settings.projectionKind, t]
  );

  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 600,
  }));

  useEffect(() => {
    const onResize = () => {
      const { innerWidth: w, innerHeight: h } = window;
      // A lower window of the same width is the keyboard, which must not rescale everything
      setViewportSize((prev) => ({ w, h: prev.w === w ? Math.max(prev.h, h) : h }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const effectiveUiScalePercent = useMemo(() => {
    if (typeof settings.uiScale === 'number' && Number.isFinite(settings.uiScale)) {
      return Math.max(MIN_UI_SCALE, Math.min(MAX_UI_SCALE, Math.round(settings.uiScale)));
    }
    const { w, h } = viewportSize;
    if (isAndroidApk) return autoUiScale(w, h);
    if (!settings.preview1024x600 && w >= 1200 && h >= 680) {
      return 120;
    }
    return 100;
  }, [settings.uiScale, settings.preview1024x600, isAndroidApk, viewportSize]);

  const shortLayout = isShortLayout(
    settings.preview1024x600 && !isAndroidApk ? 600 : viewportSize.h,
    effectiveUiScalePercent,
    settings.barHeight
  );

  // The first time before anything is drawn or measured: a wrong theme would flash and fade over
  const themeAppliedRef = useRef(false);
  if (!themeAppliedRef.current) {
    themeAppliedRef.current = true;
    applyRootTheme(
      isDark,
      settings.skin,
      settings.uiFont,
      settings.brightText,
      lang,
      effectiveUiScalePercent,
      shortLayout
    );
  }
  useLayoutEffect(() => {
    applyRootTheme(
      isDark,
      settings.skin,
      settings.uiFont,
      settings.brightText,
      lang,
      effectiveUiScalePercent,
      shortLayout
    );
  }, [isDark, settings.skin, settings.uiFont, settings.brightText, lang, effectiveUiScalePercent, shortLayout]);

  // Sync auto call-to-speaker preference to native Android service/receiver
  useEffect(() => {
    setNativeAutoSwitchCallToSpeaker(Boolean(settings.autoSwitchCallToSpeaker));
  }, [settings.autoSwitchCallToSpeaker]);

  // Sync Ignition / Wake Auto-Start configuration to native Android SharedPreferences
  useEffect(() => {
    setNativeAutoStartConfig({
      enabled: Boolean(settings.autoStartEnabled),
      packages: Array.isArray(settings.autoStartPackages) ? settings.autoStartPackages : [],
      returnToLauncher: Boolean(settings.autoStartReturnToLauncher),
      returnDelaySec: settings.autoStartReturnDelaySec ?? 4,
      resumeMedia: Boolean(settings.autoStartResumeMedia),
    });
  }, [
    settings.autoStartEnabled,
    settings.autoStartPackages,
    settings.autoStartReturnToLauncher,
    settings.autoStartReturnDelaySec,
    settings.autoStartResumeMedia,
  ]);

  // Compute active brightness (Auto follows GPS Day/Night theme, Manual uses slider)
  const isRunningDemo = demo !== null;
  const isDarkPlace = demo ? demo.inTunnel : inTunnel && settings.tunnelDim;
  const effectiveBrightness = useMemo(() => {
    if (followsSun) {
      const { nightBrightness, dayBrightness } = settings;
      if (isDarkPlace) return nightBrightness;
      return isRunningDemo ? dayBrightness : sunBrightness(sunAltitude, nightBrightness, dayBrightness);
    }
    if (settings.brightnessMode === 'auto') {
      return Math.max(0, Math.min(100, isDark ? settings.nightBrightness : settings.dayBrightness));
    }
    return Math.max(0, Math.min(100, settings.brightness));
  }, [
    settings.brightnessMode,
    settings.dayBrightness,
    settings.nightBrightness,
    settings.brightness,
    isDark,
    followsSun,
    isDarkPlace,
    isRunningDemo,
    sunAltitude,
  ]);

  const userBrightnessEditRef = useRef<boolean>(false);
  const brightnessControllerRef = useRef(settings.brightnessController);
  brightnessControllerRef.current = settings.brightnessController;
  /** The level that only the launcher decides about */
  const keptBrightnessRef = useRef<number | null>(null);
  keptBrightnessRef.current =
    settings.brightnessController === 'app' || followsSun ? effectiveBrightness : null;
  const prevBrightnessDarkRef = useRef<boolean>(isDark);
  const prevBrightnessRef = useRef<number | null>(null);

  // Sync hardware brightness & observe external Android system brightness changes (headlights / status bar)
  useEffect(() => {
    const isUserEdit = userBrightnessEditRef.current;
    userBrightnessEditRef.current = false;
    const themeFlipped = prevBrightnessDarkRef.current !== isDark;
    prevBrightnessDarkRef.current = isDark;
    const sunMoved = followsSun && prevBrightnessRef.current !== effectiveBrightness;
    prevBrightnessRef.current = effectiveBrightness;

    if (settings.brightnessController === 'app') {
      setNativeAndroidBrightness(effectiveBrightness, true);
      if (isAndroidApk) {
        setSystemBrightness((prev) =>
          prev ? { ...prev, percent: effectiveBrightness } : prev
        );
      }
      return;
    }

    // System brightness mode: release any per-window override so Android controls brightness freely,
    // while still letting explicit app slider moves (or auto day/night flips) write to system brightness.
    if (isUserEdit || sunMoved || (!followsSun && themeFlipped && settings.brightnessMode === 'auto')) {
      setNativeAndroidBrightness(effectiveBrightness, false);
      if (isAndroidApk) {
        setSystemBrightness((prev) =>
          prev ? { ...prev, percent: effectiveBrightness } : prev
        );
      }
    } else if (isAndroidApk) {
      clearNativeAndroidBrightnessOverride();
      const live = getNativeSystemBrightness();
      if (live) {
        setSystemBrightness(live);
        setSettings((prev) =>
          prev.brightness !== live.percent ? { ...prev, brightness: live.percent } : prev
        );
      }
    }
  }, [
    effectiveBrightness,
    settings.brightnessController,
    settings.brightnessMode,
    followsSun,
    isDark,
    isAndroidApk,
  ]);

  useEffect(() => {
    if (!isAndroidApk) return;
    const initial = getNativeSystemBrightness();
    if (initial) {
      setSystemBrightness(initial);
    }
    let headlightTimers: number[] = [];
    const keepBrightness = () => {
      const wanted = keptBrightnessRef.current;
      const live = getNativeSystemBrightness();
      if (wanted === null || !live || live.percent === wanted) return;
      setNativeAndroidBrightness(wanted, brightnessControllerRef.current === 'app');
      setSystemBrightness({ ...live, percent: wanted });
    };
    const onHeadlights = () => {
      headlightTimers.forEach(window.clearTimeout);
      headlightTimers = HEADLIGHTS_CHECKS_MS.map((ms) => window.setTimeout(keepBrightness, ms));
    };
    const handleNativeBrightness = (e: Event) => {
      const detail = (e as CustomEvent<{ percent?: number; canWriteSettings?: boolean }>).detail;
      if (!detail || typeof detail.percent !== 'number') return;
      const pct = Math.max(0, Math.min(100, Math.round(detail.percent)));
      setSystemBrightness({
        percent: pct,
        canWriteSettings: Boolean(detail.canWriteSettings),
      });
      if (brightnessControllerRef.current === 'system') {
        setSettings((prev) => (prev.brightness !== pct ? { ...prev, brightness: pct } : prev));
      }
    };
    window.addEventListener('sync3-android-headlights', onHeadlights);
    window.addEventListener('sync3-android-brightness', handleNativeBrightness);
    return () => {
      headlightTimers.forEach(window.clearTimeout);
      window.removeEventListener('sync3-android-headlights', onHeadlights);
      window.removeEventListener('sync3-android-brightness', handleNativeBrightness);
    };
  }, [isAndroidApk]);

  const openAndroidWriteSettings = useCallback(() => {
    playClickTone();
    openNativeWriteSettingsPermission();
  }, [playClickTone]);

  const refreshInstalledApps = useCallback(() => {
    if (!isAndroidApk) return;
    setInstalledNativeApps(readInstalledApps());
  }, [isAndroidApk]);

  // Cache real Android launcher icons (72x72 PNG data URLs) on demand when running inside APK
  useEffect(() => {
    if (!isAndroidApk) return;
    const packages = new Set<string>();
    for (const app of apps) {
      if (app.packageName) packages.add(app.packageName);
    }
    for (const nativeApp of installedNativeApps) {
      if (nativeApp.packageName) packages.add(nativeApp.packageName);
    }
    const missing = [...packages].filter((pkg) => !(pkg in nativeAppIcons));
    if (missing.length === 0) return;

    // Saving a batch runs this effect again, which carries on with the remaining ones
    const batch: Record<string, string> = {};
    let next = 0;
    let timer = window.setTimeout(function readSome() {
      const sliceEnd = performance.now() + ICON_SLICE_MS;
      while (next < missing.length && next < ICON_BATCH && performance.now() < sliceEnd) {
        batch[missing[next]] = getNativeAppIcon(missing[next]);
        next += 1;
      }
      if (next < missing.length && next < ICON_BATCH) {
        timer = window.setTimeout(readSome, ICON_PAUSE_MS);
      } else {
        setNativeAppIcons((prev) => ({ ...prev, ...batch }));
      }
    }, ICON_PAUSE_MS);
    return () => window.clearTimeout(timer);
  }, [isAndroidApk, apps, installedNativeApps, nativeAppIcons]);

  const getAppIconUrl = useCallback(
    (packageName: string) => nativeAppIcons[packageName] || '',
    [nativeAppIcons]
  );

  // Continuous high-accuracy GPS watch for live speed smoothing, standstill deadzone & trip computer
  useEffect(() => {
    const onFix = (pos: Pick<GeolocationPosition, 'timestamp'> & {
      coords: Pick<
        GeolocationCoordinates,
        'latitude' | 'longitude' | 'accuracy' | 'speed' | 'heading'
      >;
    }) => {
      const lat = Number(pos.coords.latitude.toFixed(5));
      const lng = Number(pos.coords.longitude.toFixed(5));
      const accuracy = typeof pos.coords.accuracy === 'number' ? pos.coords.accuracy : 999;
      gpsAccuracyRef.current = accuracy;
      if (accuracy <= MAX_TUNNEL_ACCURACY_M) tunnelWatch.onSignal();
      const ts = pos.timestamp || Date.now();
      const prevFix = lastGpsFixRef.current;

      let rawSpeedMs: number | null =
        typeof pos.coords.speed === 'number' && !Number.isNaN(pos.coords.speed) && pos.coords.speed >= 0
          ? pos.coords.speed
          : null;

      let deltaM = 0;
      let dtSec = 0;
      if (prevFix) {
        dtSec = Math.max(0, (ts - prevFix.timestamp) / 1000);
        deltaM = haversineMeters(prevFix.lat, prevFix.lon, lat, lng);
        if (rawSpeedMs === null && dtSec >= 0.8 && dtSec <= 15 && accuracy <= 35) {
          rawSpeedMs = deltaM / dtSec;
        }
      }

      // Standstill deadzone (< 1.1 m/s ≈ 4 km/h) prevents 0-2 km/h GPS jitter at traffic lights
      if (rawSpeedMs === null || rawSpeedMs < 1.1 || accuracy > 45) {
        smoothedSpeedMphRef.current = 0;
      } else {
        const rawMph = rawSpeedMs * 2.23694;
        smoothedSpeedMphRef.current =
          smoothedSpeedMphRef.current === 0
            ? rawMph
            : 0.65 * rawMph + 0.35 * smoothedSpeedMphRef.current;
      }

      const roundedMph = Math.round(smoothedSpeedMphRef.current);
      const isMoving = smoothedSpeedMphRef.current >= 2.4;
      headlightsWatch.onSpeed(smoothedSpeedMphRef.current * 1.60934, ts);
      carWarnings.onSpeed(smoothedSpeedMphRef.current * 1.60934, Date.now());

      // Some receivers report no heading, so fall back to the direction of the last movement
      const gpsHeading = pos.coords.heading;
      if (!isMoving) {
        carHeadingRef.current = null;
      } else if (typeof gpsHeading === 'number' && !Number.isNaN(gpsHeading)) {
        carHeadingRef.current = gpsHeading;
      } else if (prevFix && accuracy <= 35 && deltaM >= 8) {
        carHeadingRef.current = bearingDeg({ lat: prevFix.lat, lng: prevFix.lon }, { lat, lng });
      }
      if (accuracy <= 50) saveLastPosition({ lat, lng });
      // Car radios often have a wrong time zone, with the clock moved by hand to match
      const clockErrorMs = ts - Date.now();
      clockErrorMsRef.current = Math.abs(clockErrorMs) > 600000 ? clockErrorMs : 0;

      setTrip((prev) => {
        const addDist =
          prevFix && accuracy <= 35 && isMoving && deltaM >= 4 && deltaM <= 500 ? deltaM : 0;
        const addMovingSec = addDist > 0 ? Math.min(dtSec, 15) : 0;
        return {
          ...prev,
          liveGpsActive: true,
          distanceMeters: prev.distanceMeters + addDist,
          movingSeconds: prev.movingSeconds + addMovingSec,
          maxSpeedMph: Math.max(prev.maxSpeedMph, roundedMph),
        };
      });

      if (accuracy <= 50) {
        lastGpsFixRef.current = { lat, lon: lng, timestamp: ts };
      }

      setNav((prev) => ({
        ...prev,
        gpsCoords: { lat, lon: lng },
        mapCenter: { lat, lng },
        speedMph: roundedMph,
        headingDeg: carHeadingRef.current ?? prev.headingDeg,
        drivingSim: false,
      }));
    };
    // Android gives the page no positions of its own while another app covers it
    const onBackgroundFix = (event: Event) => {
      if (document.hidden) onFix((event as CustomEvent).detail);
    };
    window.addEventListener('sync3-android-gps', onBackgroundFix);
    const watchId = navigator.geolocation?.watchPosition(
      onFix,
      () => {
        // Keep demo / fallback location if geolocation permission is denied
      },
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
    );
    return () => {
      window.removeEventListener('sync3-android-gps', onBackgroundFix);
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
    };
  }, []);

  // Speed limit: the roads around the car come from OpenStreetMap, then every GPS fix is matched
  // to them locally, so the sign changes right after a turn without waiting for the network.
  const hasSpeedLimitPosition = !isAndroidApk || nav.gpsCoords !== null;
  const speedLimitLat = nav.gpsCoords ? nav.gpsCoords.lat : nav.mapCenter.lat;
  const speedLimitLng = nav.gpsCoords ? nav.gpsCoords.lon : nav.mapCenter.lng;
  const speedLimitPositionRef = useRef<LatLng>({ lat: speedLimitLat, lng: speedLimitLng });
  speedLimitPositionRef.current = { lat: speedLimitLat, lng: speedLimitLng };

  const updateSpeedLimit = useCallback(() => {
    const nearby = nearbyRoadsRef.current;
    if (!nearby) return;
    const car: CarPosition = { ...speedLimitPositionRef.current, headingDeg: carHeadingRef.current };
    const match = matchRoad(nearby.roads, car, matchedRoadIdRef.current);
    if (!isAndroidApk || gpsAccuracyRef.current <= MAX_TUNNEL_ACCURACY_M) {
      tunnelWatch.onPlace({
        roads: nearby.roads,
        tunnels: nearby.tunnels,
        car,
        roadId: match?.roadId ?? null,
        speedMs: smoothedSpeedMphRef.current / 2.23694,
      });
    }
    if (match) {
      matchedRoadIdRef.current = match.roadId;
      const { info } = match;
      setNav((prev) =>
        prev.speedLimit?.limitKmh === info.limitKmh &&
        prev.speedLimit.roadName === info.roadName &&
        prev.speedLimit.isEstimated === info.isEstimated
          ? prev
          : { ...prev, speedLimit: info, currentStreet: info.roadName || prev.currentStreet }
      );
      return;
    }
    // Well outside the downloaded area (no internet): an old sign would be worse than none
    const { center } = nearby;
    if (haversineMeters(center.lat, center.lng, car.lat, car.lng) > ROADS_RADIUS_M * 2) {
      matchedRoadIdRef.current = null;
      setNav((prev) => (prev.speedLimit ? { ...prev, speedLimit: null } : prev));
    }
  }, [isAndroidApk, tunnelWatch]);
  useEffect(() => tunnelWatch.stop, [tunnelWatch]);

  // Overspeed sound; the sign itself turns red in the components
  const overspeedAlertRef = useRef<OverspeedAlertState>({ armed: true, lastAlertMs: -Infinity });
  const alertLimitKmh = settings.speedLimitMode === 'off' ? null : nav.speedLimit?.limitKmh;
  useEffect(() => {
    if (!settings.overspeedSound || document.hidden) return;
    const { state, alert } = nextOverspeedAlert(
      overspeedAlertRef.current,
      nav.speedMph,
      alertLimitKmh,
      settings.overspeedToleranceKmh,
      Date.now()
    );
    overspeedAlertRef.current = state;
    if (alert) playOverspeedTone();
  }, [
    alertLimitKmh,
    nav.speedMph,
    playOverspeedTone,
    settings.overspeedSound,
    settings.overspeedToleranceKmh,
  ]);

  // The download deliberately outlives later GPS fixes: aborting it on every fix would starve it
  // on a slow connection.
  useEffect(() => {
    if (!nav.activeMapDestination) forgetRouteOverview();
  }, [nav.activeMapDestination]);

  const watchesTunnels = isAutoTheme && settings.tunnelDim;
  const reportsHeadlights = useHeadlights() !== null;
  const reportsBattery = useReportsBattery();
  const remindsOverApps =
    settings.carPopupsOverApps &&
    ((reportsHeadlights && settings.headlightsReminder) || (reportsBattery && settings.carWarnings));
  const needsBackgroundGps = watchesTunnels || remindsOverApps;
  useEffect(() => setNativeBackgroundGps(needsBackgroundGps), [needsBackgroundGps]);
  const needsRoads = settings.speedLimitMode !== 'off' || watchesTunnels;
  useEffect(() => {
    if (!needsRoads) {
      speedLimitRequestRef.current?.abort();
      return;
    }
    if (!hasSpeedLimitPosition || (document.hidden && !watchesTunnels)) return;
    updateSpeedLimit();
    if (speedLimitRequestRef.current) return;
    const position = { lat: speedLimitLat, lng: speedLimitLng };
    if (!shouldQuerySpeedLimit(lastSpeedLimitQueryRef.current, position, Date.now())) return;

    const query = { ...position, ts: Date.now(), ok: true };
    lastSpeedLimitQueryRef.current = query;
    const controller = new AbortController();
    speedLimitRequestRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 15000);

    fetchRoadsNearby(position.lat, position.lng, controller.signal)
      .then((roads) => {
        if (controller.signal.aborted) return;
        nearbyRoadsRef.current = { center: position, roads, tunnels: findTunnels(roads) };
        updateSpeedLimit();
      })
      .catch(() => {
        query.ok = false;
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
        speedLimitRequestRef.current = null;
      });
  }, [
    hasSpeedLimitPosition,
    speedLimitLat,
    speedLimitLng,
    needsRoads,
    watchesTunnels,
    updateSpeedLimit,
  ]);

  useEffect(() => () => speedLimitRequestRef.current?.abort(), []);

  // Fetch live Open-Meteo weather after a few km of driving, on manual refresh, or every 15 min
  const [weatherAnchor, setWeatherAnchor] = useState<LatLng | null>(null);
  useEffect(() => {
    if (!nav.gpsCoords) return;
    const current = { lat: nav.gpsCoords.lat, lng: nav.gpsCoords.lon };
    setWeatherAnchor((prev) => nextWeatherAnchor(prev, current));
  }, [nav.gpsCoords]);

  const gpsWeatherPosition = settings.weatherLocation.useGps ? weatherAnchor : null;
  const activeWeatherLat = gpsWeatherPosition?.lat ?? settings.weatherLocation.lat;
  const activeWeatherLng = gpsWeatherPosition?.lng ?? settings.weatherLocation.lng;
  const activeWeatherName = gpsWeatherPosition
    ? `${t.common.currentGps} (${gpsWeatherPosition.lat.toFixed(2)}, ${gpsWeatherPosition.lng.toFixed(2)})`
    : settings.weatherLocation.name;

  useEffect(() => {
    let cancelled = false;
    let retryId: number | undefined;

    const loadWeather = async () => {
      window.clearTimeout(retryId);
      retryId = undefined;
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const data = await fetchOpenMeteoWeather(
          activeWeatherLat,
          activeWeatherLng,
          activeWeatherName,
          settings.clock24h,
          lang
        );
        if (cancelled) return;
        setWeather(data);
        saveWeather(data);
        setSettings((prev) =>
          prev.outsideTempF === data.current.tempF
            ? prev
            : { ...prev, outsideTempF: data.current.tempF }
        );
      } catch (err: unknown) {
        if (cancelled) return;
        setWeatherError(err instanceof Error ? err.message : 'Unable to reach Open-Meteo');
        // The head unit often gets internet only some time after ignition
        retryId = window.setTimeout(() => void loadWeather(), 60 * 1000);
      } finally {
        if (!cancelled) {
          setWeatherLoading(false);
        }
      }
    };

    void loadWeather();
    const intervalId = window.setInterval(() => {
      void loadWeather();
    }, 15 * 60 * 1000);
    const onOnline = () => {
      if (retryId !== undefined) void loadWeather();
    };
    window.addEventListener('online', onOnline);

    return () => {
      cancelled = true;
      window.clearTimeout(retryId);
      window.removeEventListener('online', onOnline);
      window.clearInterval(intervalId);
    };
  }, [activeWeatherLat, activeWeatherLng, activeWeatherName, settings.clock24h, lang, weatherRefreshNonce]);

  // Sync real Android Bluetooth devices, Wi-Fi, SIM cellular, live MediaSession, Contacts, and Call Log
  const refreshNativeMediaNow = useCallback(() => {
    if (!isAndroidApk) return;
    const media = getNativeMediaSession();
    if (media) {
      setNativeMedia((prev) => (isSameMediaSession(prev, media) ? prev : media));
      setNativeMediaPositionSec(media.positionSec);
      if (media.active && media.title) {
        const entryId = `${media.packageName}|${media.title}|${media.artist}`;
        setNativeMediaHistory((prev) => {
          if (prev[0]?.id === entryId && prev[0].artworkUrl === media.artworkDataUrl) return prev;
          const filtered = prev.filter((item) => item.id !== entryId);
          return [
            {
              id: entryId,
              title: media.title,
              artist: media.artist || media.appName,
              album: media.album,
              artworkUrl: media.artworkDataUrl,
              appName: media.appName,
              packageName: media.packageName,
            },
            ...filtered,
          ].slice(0, 15);
        });
      }
    }
  }, [isAndroidApk]);

  // Before the picture, so that the new source never shows the track of the previous one
  useLayoutEffect(() => {
    if (!isAndroidApk) return;
    setNativeMediaPackages(sourcePackages);
    refreshNativeMediaNow();
  }, [isAndroidApk, refreshNativeMediaNow, sourcePackages]);

  const syncNativePhoneData = useCallback(() => {
    if (!isAndroidApk) return;
    const perms = getNativePhonePermissions();
    setPhonePermissions(perms);

    const wifi = getNativeWifiStatus();
    if (wifi) {
      setNativeWifiStatus(wifi);
      setSettings((prev) =>
        prev.wifiConnected === wifi.connected && prev.wifiSsid === (wifi.ssid || 'Wi-Fi')
          ? prev
          : {
              ...prev,
              wifiConnected: wifi.connected,
              wifiSsid: wifi.ssid || 'Wi-Fi',
            }
      );
    }

    const cell = getNativeCellularStatus();
    if (cell) {
      setNativeCellularStatus(cell);
    }

    refreshNativeMediaNow();

    setIsBluetoothOn(isNativeBluetoothOn());
    if (perms.bluetooth) {
      const nativeDevices = getNativeBluetoothDevices();
      setDevices(nativeDevices);
    }

    if (perms.contacts) {
      const nativeContacts = getNativeContacts();
      setContacts((prev) => {
        const prevFavPhones = new Set(
          prev.filter((c) => c.favorite).map((c) => c.phone.replace(/\D/g, ''))
        );
        return nativeContacts.map((c) => ({
          ...c,
          favorite: c.favorite || prevFavPhones.has(c.phone.replace(/\D/g, '')),
        }));
      });
    }

    if (perms.callLog) {
      const nativeRecents = getNativeCallLog();
      setRecents(nativeRecents);
    }
  }, [isAndroidApk, refreshNativeMediaNow]);

  const contactsRef = useRef(contacts);
  contactsRef.current = contacts;
  const incomingCallRef = useRef<IncomingCall | null>(null);
  incomingCallRef.current = incomingCall;
  // In case this head unit never reports that the ringing stopped
  useEffect(() => {
    if (!incomingCall) return;
    const id = window.setTimeout(() => setIncomingCall(null), 75000);
    return () => window.clearTimeout(id);
  }, [incomingCall]);
  const beginIncomingCall = useCallback((call: IncomingCall) => {
    setActiveCall({
      name: call.name || call.phone,
      phone: call.phone,
      startedAt: Date.now(),
      muted: false,
      onHold: false,
      privacyHandset: false,
    });
    setActiveTabRaw('phone');
  }, []);

  const applyNativeCanbusClimate = useCallback(() => {
    if (!isAndroidApk) return;
    const data = getNativeCanbusClimate();
    if (!data) return;

    const cToF = (c: number) => Math.max(60, Math.min(85, Math.round((c * 9) / 5 + 32)));
    const hasClimateFields =
      data.driverTempC !== undefined ||
      data.passengerTempC !== undefined ||
      data.fanSpeed !== undefined ||
      data.ac !== undefined ||
      data.power !== undefined ||
      data.dual !== undefined;

    if (hasClimateFields) {
      // Each broadcast may carry only some fields, so keep the ones received earlier
      const received = Object.fromEntries(
        Object.entries(data).filter(([, v]) => v !== undefined)
      ) as unknown as NativeCanbusClimate;
      // The messages of mcu_service are complete: a temperature missing there is not shown by the car
      setCarClimate((prev) => (data.sourceAction === 'mcu_service' ? data : { ...prev, ...received }));
      setClimate((prev) => ({
        ...prev,
        power: data.power !== undefined ? data.power : prev.power,
        ac: data.ac !== undefined ? data.ac : prev.ac,
        dual: data.dual !== undefined ? data.dual : prev.dual,
        fanSpeed:
          data.fanSpeed !== undefined ? Math.max(0, Math.min(7, data.fanSpeed)) : prev.fanSpeed,
        driverTempF:
          data.driverTempC !== undefined ? cToF(data.driverTempC) : prev.driverTempF,
        passengerTempF:
          data.passengerTempC !== undefined
            ? cToF(data.passengerTempC)
            : data.driverTempC !== undefined && !prev.dual
            ? cToF(data.driverTempC)
            : prev.passengerTempF,
      }));
    }

    if (data.outsideTempC !== undefined) {
      setCarOutsideTempF((data.outsideTempC * 9) / 5 + 32);
    }
  }, [isAndroidApk]);

  useEffect(() => {
    if (!isAndroidApk) return;
    syncNativePhoneData();
    applyNativeCanbusClimate();
    const handleNativeUpdate = () => {
      syncNativePhoneData();
    };
    const handleCallRinging = (e: Event) => {
      const call = (e as CustomEvent<NativeIncomingCall>).detail;
      const saved = findContactByPhone(contactsRef.current, call.phone);
      setIncomingCall((prev) => ({
        phone: call.phone || prev?.phone || '',
        name: call.name || saved?.name || prev?.name || '',
      }));
    };
    const handleCallAnswered = () => {
      const call = incomingCallRef.current;
      setIncomingCall(null);
      if (call) beginIncomingCall(call);
    };
    const handleCallEnded = () => {
      setIncomingCall(null);
      setActiveCall(null);
    };
    const handleClimateUpdate = () => {
      applyNativeCanbusClimate();
    };
    window.addEventListener('sync3-android-phone-updated', handleNativeUpdate);
    window.addEventListener('sync3-android-climate-updated', handleClimateUpdate);
    window.addEventListener('sync3-android-call-ringing', handleCallRinging);
    window.addEventListener('sync3-android-call-answered', handleCallAnswered);
    window.addEventListener('sync3-android-call-ended', handleCallEnded);
    const stopStatusPoll = startVisiblePoll(() => {
      const wifi = getNativeWifiStatus();
      if (wifi) setNativeWifiStatus(wifi);
      const cell = getNativeCellularStatus();
      if (cell) setNativeCellularStatus(cell);
      setIsBluetoothOn(isNativeBluetoothOn());
      if (getNativePhonePermissions().bluetooth) {
        setDevices(getNativeBluetoothDevices());
      }
    }, 15000);
    const stopMediaPoll = startVisiblePoll(refreshNativeMediaNow, 2000);
    return () => {
      window.removeEventListener('sync3-android-phone-updated', handleNativeUpdate);
      window.removeEventListener('sync3-android-climate-updated', handleClimateUpdate);
      window.removeEventListener('sync3-android-call-ringing', handleCallRinging);
      window.removeEventListener('sync3-android-call-answered', handleCallAnswered);
      window.removeEventListener('sync3-android-call-ended', handleCallEnded);
      stopStatusPoll();
      stopMediaPoll();
    };
  }, [
    isAndroidApk,
    syncNativePhoneData,
    refreshNativeMediaNow,
    applyNativeCanbusClimate,
    beginIncomingCall,
  ]);

  const wifiStatus: NativeWifiStatus = useMemo(
    () =>
      isAndroidApk && nativeWifiStatus
        ? nativeWifiStatus
        : {
            connected: settings.wifiConnected,
            level: settings.wifiConnected ? 4 : 0,
            ssid: settings.wifiSsid,
          },
    [isAndroidApk, nativeWifiStatus, settings.wifiConnected, settings.wifiSsid]
  );

  const cellularStatus: NativeCellularStatus = useMemo(
    () =>
      isAndroidApk && nativeCellularStatus
        ? nativeCellularStatus
        : {
            hasSim: false,
            level: 0,
            carrier: '',
            networkType: '',
          },
    [isAndroidApk, nativeCellularStatus]
  );

  // Persist launcher preferences
  useEffect(() => {
    try {
      const slice: PersistedSlice = {
        settings,
        climate,
        sound,
        presets,
        apps,
        qrTileAdded: true,
        contacts,
        dspBands,
        netRadioStationId,
        netRadioPresetIds,
        netRadioPreferredStreams,
        customNetRadioStations,
        lastAudioSource: audioSource,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
    } catch {
      // Storage quota ignored
    }
  }, [
    settings,
    climate,
    sound,
    presets,
    apps,
    contacts,
    dspBands,
    netRadioStationId,
    netRadioPresetIds,
    netRadioPreferredStreams,
    customNetRadioStations,
    audioSource,
  ]);

  const getNetRadioStationById = useCallback(
    (id: string): InternetRadioStation =>
      initialAllStations.find((s) => s.id === id) ?? getPolishStationById(id),
    [initialAllStations]
  );

  const activeNetRadioStation = useMemo(
    () => getNetRadioStationById(netRadioStationId),
    [getNetRadioStationById, netRadioStationId]
  );

  const activeNetRadioStream = useMemo(() => {
    const byActive = activeNetRadioStation.streams.find((s) => s.id === activeNetRadioStreamId);
    if (byActive) return byActive;
    return resolveStationStream(
      activeNetRadioStation,
      netRadioPreferredStreams[activeNetRadioStation.id]
    );
  }, [activeNetRadioStation, activeNetRadioStreamId, netRadioPreferredStreams]);

  useEffect(() => {
    netRadioStationRef.current = activeNetRadioStation;
  }, [activeNetRadioStation]);

  useEffect(() => {
    netRadioPreferredStreamsRef.current = netRadioPreferredStreams;
  }, [netRadioPreferredStreams]);

  const getOrderedStreamsForStation = useCallback(
    (station: InternetRadioStation, overrideStreamId?: string | null): InternetRadioStream[] => {
      const sorted = [...station.streams].sort((a, b) => b.bitrateKbps - a.bitrateKbps);
      const preferredId =
        overrideStreamId === undefined
          ? netRadioPreferredStreamsRef.current[station.id]
          : overrideStreamId ?? undefined;
      if (!preferredId) return sorted;
      const chosen = sorted.find((s) => s.id === preferredId);
      if (!chosen) return sorted;
      return [chosen, ...sorted.filter((s) => s.id !== chosen.id)];
    },
    []
  );

  const getOrCreateNetAudio = useCallback((): HTMLAudioElement => {
    if (!netAudioRef.current) {
      const audio = new Audio();
      audio.preload = 'none';
      netAudioRef.current = audio;
    }
    return netAudioRef.current;
  }, []);

  const mutedRef = useRef(muted);
  const volumeRef = useRef(volume);
  const volumeMaxRef = useRef(volumeMax);
  useEffect(() => {
    mutedRef.current = muted;
    volumeRef.current = volume;
    volumeMaxRef.current = volumeMax;
  }, [muted, volume, volumeMax]);

  // Reconnect bookkeeping for the current listening session
  const radioRetryRef = useRef({
    count: 0,
    failingSince: null as number | null,
    hasPlayed: false,
    stallTimer: undefined as number | undefined,
    retryTimer: undefined as number | undefined,
    pendingRetry: null as (() => void) | null,
  });

  const clearNetRadioTimers = useCallback(() => {
    const retry = radioRetryRef.current;
    window.clearTimeout(retry.stallTimer);
    window.clearTimeout(retry.retryTimer);
    retry.pendingRetry = null;
  }, []);

  const stopNetRadioStream = useCallback(() => {
    if (hasNativeRadio()) {
      controlNativeRadio('stop');
      setNetRadioStatus('idle');
      return;
    }
    netRadioAttemptRef.current += 1;
    clearNetRadioTimers();
    const audio = netAudioRef.current;
    if (audio) {
      audio.onplaying = null;
      audio.onwaiting = null;
      audio.onerror = null;
      audio.onended = null;
      try {
        audio.pause();
        audio.removeAttribute('src');
        audio.load();
      } catch {
        // Ignore audio teardown errors
      }
    }
    setNetRadioStatus('idle');
  }, [clearNetRadioTimers]);

  const connectNetRadioStream = useCallback(
    (station: InternetRadioStation, overrideStreamId: string | null | undefined, streamIndex: number) => {
      const retry = radioRetryRef.current;
      clearNetRadioTimers();
      const ordered = getOrderedStreamsForStation(station, overrideStreamId);
      const stream = ordered[streamIndex];
      if (!stream) {
        setNetRadioStatus('error');
        return;
      }

      const attemptId = ++netRadioAttemptRef.current;
      const isCurrent = () => netRadioAttemptRef.current === attemptId;
      const audio = getOrCreateNetAudio();
      audio.volume = mutedRef.current
        ? 0
        : isAndroidApk
          ? 1
          : Math.max(0, Math.min(1, volumeRef.current / volumeMaxRef.current));

      setActiveNetRadioStreamId(stream.id);
      setNetRadioStatus('connecting');

      const handleFailure = () => {
        if (!isCurrent()) return;
        // A single failure can surface as several events; only the first one counts
        netRadioAttemptRef.current += 1;
        clearNetRadioTimers();
        const nowMs = Date.now();
        retry.failingSince ??= nowMs;
        if (streamIndex + 1 < ordered.length) {
          connectNetRadioStream(station, overrideStreamId, streamIndex + 1);
          return;
        }
        const delay = radioRetryDelayMs(retry.count, retry.hasPlayed, nowMs - retry.failingSince);
        if (delay === null) {
          setNetRadioStatus('error');
          return;
        }
        retry.count += 1;
        setNetRadioStatus('connecting');
        retry.pendingRetry = () => connectNetRadioStream(station, overrideStreamId, 0);
        retry.retryTimer = window.setTimeout(retry.pendingRetry, delay);
      };

      const armStallTimer = () => {
        window.clearTimeout(retry.stallTimer);
        retry.stallTimer = window.setTimeout(() => {
          // Paused means Android took audio focus away, not that the stream died
          if (!audio.paused) handleFailure();
        }, RADIO_STALL_TIMEOUT_MS);
      };

      audio.onplaying = () => {
        if (!isCurrent()) return;
        window.clearTimeout(retry.stallTimer);
        retry.count = 0;
        retry.failingSince = null;
        retry.hasPlayed = true;
        setNetRadioStatus('playing');
      };
      audio.onwaiting = () => {
        if (!isCurrent()) return;
        setNetRadioStatus('connecting');
        armStallTimer();
      };
      audio.onerror = handleFailure;
      audio.onended = handleFailure;
      armStallTimer();

      try {
        audio.removeAttribute('crossorigin');
        audio.src = stream.url;
        audio.load();
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch((err) => {
            if (!isCurrent()) return;
            if (err && err.name === 'AbortError') return;
            if (err && err.name === 'NotAllowedError') {
              // Browser wants a tap first; retrying on our own cannot help
              clearNetRadioTimers();
              setNetRadioStatus('error');
              return;
            }
            handleFailure();
          });
        }
      } catch {
        handleFailure();
      }
    },
    [clearNetRadioTimers, getOrderedStreamsForStation, getOrCreateNetAudio, isAndroidApk]
  );

  const startNetRadioStream = useCallback(
    (
      station: InternetRadioStation,
      overrideStreamId?: string | null,
      streamIndex = 0,
      afterIgnition = false
    ) => {
      if (hasNativeRadio()) {
        const known = allNetRadioStationsRef.current;
        const list = known.some((s) => s.id === station.id) ? known : [station, ...known];
        playNativeRadio(
          station.id,
          list.map((item) => {
            const chosen = item.id === station.id;
            const streams = getOrderedStreamsForStation(
              chosen ? station : item,
              chosen ? overrideStreamId : undefined
            );
            return { station: item, streamUrls: streams.map((stream) => stream.url) };
          }),
          afterIgnition
        );
        setNetRadioStatus('connecting');
        return;
      }
      const retry = radioRetryRef.current;
      retry.count = 0;
      retry.failingSince = null;
      retry.hasPlayed = false;
      connectNetRadioStream(station, overrideStreamId, streamIndex);
    },
    [connectNetRadioStream, getOrderedStreamsForStation]
  );

  // The native player reports its state, including station changes made on the steering wheel
  useEffect(() => {
    if (!hasNativeRadio()) return;
    const applyState = (state: NativeRadioState | null) => {
      if (!state || audioSourceRef.current !== 'netradio') return;
      setNetRadioStatus(state.status);
      const station = allNetRadioStationsRef.current.find((s) => s.id === state.stationId);
      if (!station) return;
      setNetRadioStationId(station.id);
      const stream = station.streams.find((s) => s.url === state.streamUrl);
      if (stream) setActiveNetRadioStreamId(stream.id);
    };
    const onState = (e: Event) => applyState((e as CustomEvent<NativeRadioState>).detail);
    window.addEventListener('sync3-android-radio-state', onState);
    applyState(getNativeRadioState());
    return () => window.removeEventListener('sync3-android-radio-state', onState);
  }, []);

  // Do not sit out the backoff once the network is back
  useEffect(() => {
    const onOnline = () => {
      const { pendingRetry, retryTimer } = radioRetryRef.current;
      if (!pendingRetry) return;
      window.clearTimeout(retryTimer);
      pendingRetry();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  // Live Now Playing track / show metadata polling for active Polish station
  useEffect(() => {
    if (audioSource !== 'netradio') {
      setNetRadioNowPlaying(null);
      return;
    }
    let cancelled = false;
    setNetRadioNowPlaying((prev) =>
      prev && prev.stationId === activeNetRadioStation.id ? prev : null
    );

    const pollNowPlaying = async () => {
      const info = await fetchPolishStationNowPlaying(
        activeNetRadioStation,
        activeNetRadioStream.url
      );
      if (!cancelled) {
        setNetRadioNowPlaying((prev) => {
          if (info) return info;
          // Keep last valid track for the same station briefly on transient network hiccup
          return prev && prev.stationId === activeNetRadioStation.id ? prev : null;
        });
      }
    };

    void pollNowPlaying();
    const stopPoll = startVisiblePoll(() => {
      if (netRadioStatus === 'playing' || netRadioStatus === 'connecting') {
        void pollNowPlaying();
      }
    }, 20000);

    return () => {
      cancelled = true;
      stopPoll();
    };
  }, [audioSource, activeNetRadioStation, activeNetRadioStream.url, netRadioStatus]);

  // Sync live volume & mute to active HTML5 internet radio stream
  useEffect(() => {
    window.Sync3Android?.setRadioMuted?.(muted);
    const audio = netAudioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : isAndroidApk ? 1 : Math.max(0, Math.min(1, volume / volumeMax));
  }, [volume, volumeMax, muted, isAndroidApk]);

  // Stop internet radio cleanly when switching away or receiving a call
  useEffect(() => {
    if (audioSource !== 'netradio' || (activeCall && !hasNativeRadio())) {
      stopNetRadioStream();
    }
  }, [audioSource, activeCall, stopNetRadioStream]);

  // Native radio waits out the call and then comes back
  const onPhone = Boolean(activeCall || incomingCall);
  const radioPausedByCallRef = useRef(false);
  useEffect(() => {
    if (!hasNativeRadio()) return;
    if (onPhone) {
      const status = getNativeRadioState()?.status;
      if (status === 'playing' || status === 'connecting') {
        radioPausedByCallRef.current = true;
        controlNativeRadio('pause');
      }
    } else if (radioPausedByCallRef.current) {
      radioPausedByCallRef.current = false;
      if (audioSourceRef.current === 'netradio') controlNativeRadio('resume');
    }
  }, [onPhone]);

  // Auto-switch away if the currently active audio source gets disabled in Settings
  useEffect(() => {
    if (!settings.enabledAudioSources[audioSource]) {
      const fallback = playableAudioSources.find((src) => settings.enabledAudioSources[src]);
      if (fallback) {
        setAudioSource(fallback);
      }
    }
  }, [audioSource, playableAudioSources, settings.enabledAudioSources]);

  // Auto-switch away if the currently active dock tab gets hidden in Settings
  useEffect(() => {
    if (activeTab !== 'home' && settings.visibleDockTabs[activeTab] === false) {
      setActiveTabRaw('home');
    }
  }, [activeTab, settings.visibleDockTabs]);

  // Radio that was playing when the car was switched off comes back with the ignition, both after
  // a cold start and after the head unit wakes up from sleep
  useEffect(() => {
    setNativeRadioResumeEnabled(settings.resumeRadioAfterIgnition);
  }, [settings.resumeRadioAfterIgnition]);

  const netRadioEnabled = settings.enabledAudioSources.netradio !== false;
  useEffect(() => {
    if (!hasNativeRadio() || !netRadioEnabled) return;
    const resume = () => {
      const status = getNativeRadioState()?.status;
      if (status === 'playing' || status === 'connecting' || !shouldResumeNativeRadio()) return;
      setAudioSource('netradio');
      startNetRadioStream(netRadioStationRef.current, null, 0, true);
    };
    if (!radioResumeCheckedRef.current) {
      radioResumeCheckedRef.current = true;
      resume();
    }
    window.addEventListener('sync3-android-wake', resume);
    return () => window.removeEventListener('sync3-android-wake', resume);
  }, [netRadioEnabled, startNetRadioStream]);

  // Cleanup audio element on unmount; the native player outlives this page on purpose
  useEffect(() => {
    return () => {
      if (!hasNativeRadio()) stopNetRadioStream();
    };
  }, [stopNetRadioStream]);

  // Media playback timer & live Android MediaSession projection
  const demoTrack = DEFAULT_TRACKS[currentTrackIndex] ?? DEFAULT_TRACKS[0];
  const useLiveNativeMedia =
    isAndroidApk &&
    Boolean(nativeMedia?.active) &&
    (sourcePackages.length === 0 || sourcePackages.includes(nativeMedia?.packageName ?? '')) &&
    audioSource !== 'fm' &&
    audioSource !== 'am' &&
    audioSource !== 'netradio';

  const currentTrack: MediaTrack = useMemo(() => {
    if (useLiveNativeMedia && nativeMedia) {
      return {
        id: `native-${nativeMedia.packageName}-${nativeMedia.title}`,
        title: nativeMedia.title || 'Now Playing',
        artist: nativeMedia.artist || nativeMedia.appName || 'Android Media',
        album: nativeMedia.album || nativeMedia.appName || '',
        durationSec: Math.max(0, nativeMedia.durationSec),
        coverUrl: nativeMedia.artworkDataUrl,
        source: audioSource === 'bluetooth' ? 'bluetooth' : audioSource === 'usb' ? 'usb' : 'spotify',
      };
    }
    if (isAndroidApk) {
      return {
        id: 'nothing-playing',
        title: t.audio.chooseMusic,
        artist: '',
        album: '',
        durationSec: 0,
        coverUrl: '',
        source: 'spotify',
      };
    }
    return demoTrack;
  }, [useLiveNativeMedia, nativeMedia, demoTrack, audioSource, isAndroidApk, t]);

  const nothingPlaying = isAndroidApk && audioSource !== 'netradio' && !useLiveNativeMedia;

  const effectiveIsPlaying =
    audioSource === 'netradio'
      ? netRadioStatus === 'playing' || netRadioStatus === 'connecting'
      : useLiveNativeMedia && nativeMedia
        ? nativeMedia.isPlaying
        : !isAndroidApk && isPlaying;
  const effectiveElapsedSec =
    useLiveNativeMedia && nativeMedia
      ? Math.min(currentTrack.durationSec || Infinity, nativeMediaPositionSec)
      : isAndroidApk
        ? 0
        : trackElapsedSec;

  useEffect(() => {
    if (isAndroidApk) return;
    if (!isPlaying || audioSource === 'fm' || audioSource === 'am' || audioSource === 'netradio' || activeCall) return;
    const id = window.setInterval(() => {
      setTrackElapsedSec((prev) => {
        if (prev + 1 >= demoTrack.durationSec) {
          if (repeat) return 0;
          setCurrentTrackIndex((idx) =>
            shuffle ? Math.floor(Math.random() * DEFAULT_TRACKS.length) : (idx + 1) % DEFAULT_TRACKS.length
          );
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isAndroidApk, isPlaying, audioSource, activeCall, demoTrack.durationSec, repeat, shuffle]);

  // Simulated GPS road cruise loop
  useEffect(() => {
    if (!nav.drivingSim) return;
    const streets = [
      'Woodward Ave N',
      'Michigan Ave W',
      'Jefferson Ave E',
      'Washington Blvd',
      'Fort St',
      'Cass Ave',
    ];
    const id = window.setInterval(() => {
      setNav((prev) => {
        if (prev.activeDestination) {
          const dest = prev.activeDestination;
          const dx = dest.x - prev.carX;
          const dy = dest.y - prev.carY;
          const dist = Math.hypot(dx, dy);
          if (dist < 10) {
            return {
              ...prev,
              speedMph: 0,
              routeProgress: 1,
              currentStreet: `Arrived at ${dest.name}`,
            };
          }
          // Move orthogonally along road grid for authentic city blocks
          let stepX = 0;
          let stepY = 0;
          let heading = prev.headingDeg;
          const step = 3.2;
          if (Math.abs(dx) > 8) {
            stepX = Math.sign(dx) * Math.min(step, Math.abs(dx));
            heading = dx > 0 ? 90 : 270;
          } else {
            stepY = Math.sign(dy) * Math.min(step, Math.abs(dy));
            heading = dy > 0 ? 180 : 0;
          }
          const newProgress = Math.min(0.99, prev.routeProgress + 0.008);
          return {
            ...prev,
            carX: prev.carX + stepX,
            carY: prev.carY + stepY,
            headingDeg: heading,
            speedMph: Math.round(32 + Math.sin(Date.now() / 1500) * 6),
            routeProgress: newProgress,
            currentStreet: Math.abs(dx) > 8 ? 'Michigan Ave' : 'Woodward Ave',
          };
        }

        // Free-roam loop around downtown avenue grid (240..780)
        let { carX, carY, headingDeg } = prev;
        const speed = 2.4;
        if (headingDeg === 0) {
          carY -= speed;
          if (carY <= 260) {
            carY = 260;
            headingDeg = 90;
          }
        } else if (headingDeg === 90) {
          carX += speed;
          if (carX >= 780) {
            carX = 780;
            headingDeg = 180;
          }
        } else if (headingDeg === 180) {
          carY += speed;
          if (carY >= 720) {
            carY = 720;
            headingDeg = 270;
          }
        } else {
          carX -= speed;
          if (carX <= 240) {
            carX = 240;
            headingDeg = 0;
          }
        }
        const streetIdx =
          headingDeg === 0 ? 0 : headingDeg === 90 ? 1 : headingDeg === 180 ? 2 : 3;
        return {
          ...prev,
          carX,
          carY,
          headingDeg,
          speedMph: Math.round(36 + Math.sin(Date.now() / 1800) * 5),
          currentStreet: streets[streetIdx],
        };
      });
    }, 120);
    return () => window.clearInterval(id);
  }, [nav.drivingSim]);

  // Sync volume UI preference (internal Sync 3 knob vs Android system volume bar) to native APK
  useEffect(() => {
    if (isAndroidApk) {
      setNativeAndroidVolumeUiMode(settings.volumeControlMode, settings.volumeOverApps);
      if (settings.volumeControlMode === 'system') {
        setVolumeOverlayVisible(false);
      }
    }
  }, [isAndroidApk, settings.volumeControlMode, settings.volumeOverApps]);

  useEffect(
    () => setNativeDoorQuiet(settings.doorQuiet, settings.doorQuietResume),
    [settings.doorQuiet, settings.doorQuietResume]
  );

  useEffect(() => {
    setNativeCarPopups({
      climate: settings.climatePopup,
      doors: settings.doorsPopup,
      overApps: settings.carPopupsOverApps,
      metric: settings.units === 'metric',
      lang,
      texts: {
        climate: t.dock.climate,
        off: t.common.off,
        recirculate: t.climate.recirculate,
        windshield: t.climate.windshield,
        face: t.climate.panelVents,
        feet: t.climate.floorVents,
        doorsOpen: t.doors.open,
        frontLeft: t.doors.frontLeft,
        frontRight: t.doors.frontRight,
        rearLeft: t.doors.rearLeft,
        rearRight: t.doors.rearRight,
        trunk: t.doors.trunk,
        hood: t.doors.hood,
      },
    });
  }, [
    settings.climatePopup,
    settings.doorsPopup,
    settings.carPopupsOverApps,
    settings.units,
    lang,
    t,
  ]);

  // Volume controls + keyboard shortcuts (steering wheel buttons simulation)
  const showVolumeRing = useCallback(() => {
    if (isAndroidApk && settings.volumeControlMode === 'system') {
      setVolumeOverlayVisible(false);
      return;
    }
    setVolumeOverlayVisible(true);
    if (volumeTimerRef.current) {
      window.clearTimeout(volumeTimerRef.current);
    }
    volumeTimerRef.current = window.setTimeout(() => {
      setVolumeOverlayVisible(false);
    }, 2200);
  }, [isAndroidApk, settings.volumeControlMode]);

  const adjustVolume = useCallback(
    (delta: number) => {
      if (delta === 0) {
        if (isAndroidApk && settings.volumeControlMode === 'system') {
          showNativeAndroidVolumeBar();
        } else {
          showVolumeRing();
        }
        return;
      }
      setMuted(false);
      setVolume((v) => Math.max(0, Math.min(volumeMax, v + delta)));
      adjustNativeAndroidVolume(delta);
      showVolumeRing();
    },
    [isAndroidApk, settings.volumeControlMode, showVolumeRing, volumeMax]
  );

  const setVolumeDirect = useCallback(
    (val: number) => {
      const clamped = Math.max(0, Math.min(volumeMax, Math.round(val)));
      setMuted(false);
      setVolume(clamped);
      if (isAndroidApk) {
        setNativeAndroidVolume(clamped);
      }
      showVolumeRing();
    },
    [isAndroidApk, showVolumeRing, volumeMax]
  );

  const toggleMute = useCallback(() => {
    if (isAndroidApk) {
      const nextMuted = toggleNativeAndroidMute();
      const latest = getNativeSystemVolume();
      if (latest) {
        setVolume(latest.level);
        setVolumeMax(latest.max);
        setMuted(latest.muted);
      } else {
        setMuted((m) => (nextMuted !== null ? nextMuted : !m));
      }
    } else {
      setMuted((m) => !m);
    }
    showVolumeRing();
  }, [isAndroidApk, showVolumeRing]);

  // Sync initial Android STREAM_MUSIC volume & listen for live system/SWC volume & mute updates
  useEffect(() => {
    if (!isAndroidApk) return;
    const syncOnce = () => {
      const latest = getNativeSystemVolume();
      if (!latest) return;
      setVolume(latest.level);
      setVolumeMax(latest.max);
      setMuted((prev) => (prev === latest.muted ? prev : latest.muted));
    };
    syncOnce();
    const handleNativeVolume = (e: Event) => {
      const detail = (
        e as CustomEvent<{ level?: number; max?: number; muted?: boolean; showOverlay?: boolean }>
      ).detail;
      if (!detail) return;
      if (typeof detail.level === 'number') {
        setVolume(detail.level);
        if (detail.max) setVolumeMax(detail.max);
      }
      if (typeof detail.muted === 'boolean') {
        setMuted((prev) => (prev === detail.muted ? prev : detail.muted!));
      }
      if (detail.showOverlay !== false) {
        showVolumeRing();
      }
    };
    window.addEventListener('sync3-android-volume', handleNativeVolume);
    const stopVolumePoll = startVisiblePoll(syncOnce, 1500);
    return () => {
      window.removeEventListener('sync3-android-volume', handleNativeVolume);
      stopVolumePoll();
    };
  }, [isAndroidApk, showVolumeRing]);

  useSpeedVolume({
    speedMph: nav.speedMph,
    mode: sound.speedComp,
    paused: inTunnel || Boolean(activeCall || incomingCall),
    read: () => (isAndroidApk ? getNativeSystemVolume() : { level: volumeRef.current, max: volumeMax, muted }),
    write: (level) => {
      setVolume(level);
      volumeRef.current = level;
      if (isAndroidApk) setNativeVolumeQuietly(level);
    },
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp' && (e.ctrlKey || e.altKey)) {
        e.preventDefault();
        adjustVolume(1);
      } else if (e.key === 'ArrowDown' && (e.ctrlKey || e.altKey)) {
        e.preventDefault();
        adjustVolume(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [adjustVolume]);

  // Station info
  const stationInfo = useMemo(() => {
    if (audioSource === 'fm') {
      const rounded = Number(fmFreq.toFixed(1));
      return (
        FM_STATIONS[rounded] ?? {
          callsign: `FM ${rounded.toFixed(1)}`,
          genre: 'Stereo Broadcast',
          song: 'HD Radio Signal Locked',
        }
      );
    }
    if (audioSource === 'am') {
      return (
        AM_STATIONS[amFreq] ?? {
          callsign: `AM ${amFreq}`,
          genre: 'Talk & News',
          song: 'Clear Channel Reception',
        }
      );
    }
    return { callsign: '', genre: '', song: '' };
  }, [audioSource, fmFreq, amFreq]);

  const tuneFm = useCallback(
    (freq: number) => {
      playClickTone();
      const clamped = Math.max(87.9, Math.min(107.9, Number(freq.toFixed(1))));
      setFmFreq(clamped);
    },
    [playClickTone]
  );

  const tuneAm = useCallback(
    (freq: number) => {
      playClickTone();
      const clamped = Math.max(530, Math.min(1700, Math.round(freq / 10) * 10));
      setAmFreq(clamped);
    },
    [playClickTone]
  );

  const tuneNetRadio = useCallback(
    (stationId: string) => {
      playClickTone();
      const station = getNetRadioStationById(stationId);
      setAudioSource('netradio');
      setNetRadioStationId(station.id);
      startNetRadioStream(station);
    },
    [getNetRadioStationById, playClickTone, startNetRadioStream]
  );

  const addCustomNetRadioStation = useCallback(
    (station: InternetRadioStation, tuneImmediately = true) => {
      playClickTone();
      const normalized: InternetRadioStation = { ...station, isCustom: true };
      setCustomNetRadioStations((prev) => {
        const existsIdx = prev.findIndex(
          (s) =>
            s.id === normalized.id ||
            (s.streams[0]?.url && s.streams[0].url === normalized.streams[0]?.url)
        );
        if (existsIdx >= 0) {
          const copy = [...prev];
          copy[existsIdx] = normalized;
          return copy;
        }
        return [normalized, ...prev];
      });
      if (tuneImmediately) {
        setAudioSource('netradio');
        setNetRadioStationId(normalized.id);
        startNetRadioStream(normalized);
      }
    },
    [playClickTone, startNetRadioStream]
  );

  const removeCustomNetRadioStation = useCallback(
    (stationId: string) => {
      playClickTone();
      setCustomNetRadioStations((prev) => prev.filter((s) => s.id !== stationId));
      setNetRadioPresetIds((prev) =>
        prev.map((id, idx) => (id === stationId ? DEFAULT_NET_RADIO_PRESET_IDS[idx] ?? 'rmf-fm' : id))
      );
      if (netRadioStationId === stationId) {
        const fallback = POLISH_RADIO_STATIONS[0];
        setNetRadioStationId(fallback.id);
        if (audioSource === 'netradio' && (netRadioStatus === 'playing' || netRadioStatus === 'connecting')) {
          startNetRadioStream(fallback);
        }
      }
    },
    [audioSource, netRadioStationId, netRadioStatus, playClickTone, startNetRadioStream]
  );

  const selectNetRadioStream = useCallback(
    (stationId: string, streamId: string | null) => {
      playClickTone();
      const station = getNetRadioStationById(stationId);
      setNetRadioPreferredStreams((prev) => {
        const next = { ...prev };
        if (streamId) {
          next[station.id] = streamId;
        } else {
          delete next[station.id];
        }
        netRadioPreferredStreamsRef.current = next;
        return next;
      });
      setAudioSource('netradio');
      setNetRadioStationId(station.id);
      startNetRadioStream(station, streamId, 0);
    },
    [getNetRadioStationById, playClickTone, startNetRadioStream]
  );

  const saveCurrentNetRadioPreset = useCallback(
    (slotIndex: number) => {
      playClickTone();
      if (slotIndex < 0 || slotIndex >= 6) return;
      setNetRadioPresetIds((prev) => {
        const next = [...prev];
        next[slotIndex] = netRadioStationId;
        return next;
      });
    },
    [netRadioStationId, playClickTone]
  );

  const nextTrackOrStation = useCallback(() => {
    playClickTone();
    if (audioSource === 'fm') {
      const known = Object.keys(FM_STATIONS)
        .map(Number)
        .sort((a, b) => a - b);
      const next = known.find((f) => f > fmFreq + 0.05) ?? known[0];
      setFmFreq(next);
    } else if (audioSource === 'am') {
      const known = Object.keys(AM_STATIONS)
        .map(Number)
        .sort((a, b) => a - b);
      const next = known.find((f) => f > amFreq + 5) ?? known[0];
      setAmFreq(next);
    } else if (audioSource === 'netradio') {
      const list = initialAllStations;
      const curIdx = list.findIndex((s) => s.id === netRadioStationId);
      const nextStation = list[(curIdx + 1 + list.length) % list.length];
      setNetRadioStationId(nextStation.id);
      startNetRadioStream(nextStation);
    } else if (isAndroidApk) {
      sendNativeMediaAction('next');
      window.setTimeout(refreshNativeMediaNow, 260);
    } else {
      setCurrentTrackIndex((idx) =>
        shuffle ? Math.floor(Math.random() * DEFAULT_TRACKS.length) : (idx + 1) % DEFAULT_TRACKS.length
      );
      setTrackElapsedSec(0);
      setIsPlaying(true);
    }
  }, [
    audioSource,
    fmFreq,
    amFreq,
    initialAllStations,
    netRadioStationId,
    startNetRadioStream,
    shuffle,
    isAndroidApk,
    refreshNativeMediaNow,
    playClickTone,
  ]);

  const prevTrackOrStation = useCallback(() => {
    playClickTone();
    if (audioSource === 'fm') {
      const known = Object.keys(FM_STATIONS)
        .map(Number)
        .sort((a, b) => b - a);
      const prev = known.find((f) => f < fmFreq - 0.05) ?? known[0];
      setFmFreq(prev);
    } else if (audioSource === 'am') {
      const known = Object.keys(AM_STATIONS)
        .map(Number)
        .sort((a, b) => b - a);
      const prev = known.find((f) => f < amFreq - 5) ?? known[0];
      setAmFreq(prev);
    } else if (audioSource === 'netradio') {
      const list = initialAllStations;
      const curIdx = list.findIndex((s) => s.id === netRadioStationId);
      const prevStation = list[(curIdx - 1 + list.length) % list.length];
      setNetRadioStationId(prevStation.id);
      startNetRadioStream(prevStation);
    } else if (isAndroidApk) {
      sendNativeMediaAction('previous');
      window.setTimeout(refreshNativeMediaNow, 260);
    } else {
      setCurrentTrackIndex((idx) => (idx - 1 + DEFAULT_TRACKS.length) % DEFAULT_TRACKS.length);
      setTrackElapsedSec(0);
      setIsPlaying(true);
    }
  }, [
    audioSource,
    fmFreq,
    amFreq,
    initialAllStations,
    netRadioStationId,
    startNetRadioStream,
    isAndroidApk,
    refreshNativeMediaNow,
    playClickTone,
  ]);

  const togglePlay = useCallback(() => {
    playClickTone();
    if (audioSource === 'netradio') {
      if (netRadioStatus === 'playing' || netRadioStatus === 'connecting') {
        if (hasNativeRadio()) controlNativeRadio('pause');
        else stopNetRadioStream();
      } else {
        startNetRadioStream(netRadioStationRef.current);
      }
      return;
    }
    if (isAndroidApk && audioSource !== 'fm' && audioSource !== 'am') {
      // Nothing to control yet, so the driver gets the app itself
      if (!sendNativeMediaAction('toggle') && sourceAppPackage) {
        launchNativeAndroidPackage(sourceAppPackage);
      }
      window.setTimeout(refreshNativeMediaNow, 260);
    } else {
      setIsPlaying((p) => !p);
    }
  }, [
    audioSource,
    netRadioStatus,
    stopNetRadioStream,
    startNetRadioStream,
    isAndroidApk,
    playClickTone,
    refreshNativeMediaNow,
    sourceAppPackage,
  ]);

  // Listen for Android hardware steering wheel media keys (KEYCODE_MEDIA_NEXT / PREVIOUS / PLAY_PAUSE)
  useEffect(() => {
    if (!isAndroidApk) return;
    const handleNativeMediaKey = (e: Event) => {
      const action = (e as CustomEvent<{ action?: string }>).detail?.action;
      if (action === 'next') {
        nextTrackOrStation();
      } else if (action === 'previous') {
        prevTrackOrStation();
      } else if (action === 'toggle') {
        togglePlay();
      }
    };
    window.addEventListener('sync3-android-media-key', handleNativeMediaKey);
    return () => window.removeEventListener('sync3-android-media-key', handleNativeMediaKey);
  }, [isAndroidApk, nextTrackOrStation, prevTrackOrStation, togglePlay]);

  const saveCurrentToPreset = useCallback(
    (slot: number) => {
      playClickTone();
      const band: 'fm' | 'am' = audioSource === 'am' ? 'am' : 'fm';
      const frequency = band === 'fm' ? fmFreq : amFreq;
      setPresets((prev) =>
        prev.map((p) =>
          p.band === band && p.slot === slot
            ? {
                ...p,
                frequency,
                callsign: stationInfo.callsign || `${band.toUpperCase()} ${frequency}`,
                genre: stationInfo.genre || 'Saved Station',
              }
            : p
        )
      );
    },
    [audioSource, fmFreq, amFreq, stationInfo, playClickTone]
  );

  // Climate helpers
  const updateClimate = useCallback(
    (patch: Partial<ClimateState>) => {
      playClickTone();
      setClimate((prev) => {
        const next = { ...prev, ...patch };
        if (patch.dual === false) {
          next.passengerTempF = next.driverTempF;
        }
        return next;
      });
    },
    [playClickTone]
  );

  const adjustTemp = useCallback(
    (zone: 'driver' | 'passenger', delta: number) => {
      playClickTone();
      setClimate((prev) => {
        const clamp = (v: number) => Math.max(59, Math.min(86, v));
        if (zone === 'driver') {
          const nextDriver = clamp(prev.driverTempF + delta);
          return {
            ...prev,
            power: true,
            driverTempF: nextDriver,
            passengerTempF: prev.dual ? prev.passengerTempF : nextDriver,
          };
        }
        return {
          ...prev,
          power: true,
          dual: true,
          passengerTempF: clamp(prev.passengerTempF + delta),
        };
      });
    },
    [playClickTone]
  );

  // Phone helpers
  const connectedDevice = useMemo(() => devices.find((d) => d.connected) ?? null, [devices]);

  const connectDevice = useCallback(
    (id: string) => {
      playClickTone();
      if (isAndroidApk) {
        openNativeBluetoothSettings();
        return;
      }
      setDevices((prev) =>
        prev.map((d) => ({
          ...d,
          connected: d.id === id ? !d.connected : false,
        }))
      );
    },
    [isAndroidApk, playClickTone]
  );

  const requestAndroidPhonePermissions = useCallback(() => {
    playClickTone();
    requestNativePhonePermissions();
  }, [playClickTone]);

  const openAndroidBluetoothSettings = useCallback(() => {
    playClickTone();
    openNativeBluetoothSettings();
  }, [playClickTone]);

  const openAndroidPhoneApp = useCallback(() => {
    playClickTone();
    openNativePhoneApp();
  }, [playClickTone]);

  const openAndroidMediaAccessSettings = useCallback(() => {
    playClickTone();
    openNativeMediaAccessSettings();
  }, [playClickTone]);

  const openOverlayPermission = useCallback(() => {
    playClickTone();
    openNativeOverlayPermission();
  }, [playClickTone]);

  const toggleFavoriteContact = useCallback(
    (id: string) => {
      playClickTone();
      setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, favorite: !c.favorite } : c)));
    },
    [playClickTone]
  );

  const startCall = useCallback(
    (name: string, phone: string) => {
      playClickTone();
      const sanitized = phone.replace(/[^0-9+*#]/g, '');
      if (settings.nativeDialerHandoff && sanitized) {
        const handledNatively = dialViaNativeAndroid(sanitized);
        if (!handledNatively) {
          const link = document.createElement('a');
          link.href = `tel:${sanitized}`;
          link.style.display = 'none';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      }
      const timeStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      setActiveCall({
        name: name || phone,
        phone,
        startedAt: Date.now(),
        muted: false,
        onHold: false,
        privacyHandset: false,
      });
      setRecents((prev) => [
        {
          id: `call-${Date.now()}`,
          name: name || phone,
          phone,
          type: 'outgoing',
          timeLabel: timeStr,
        },
        ...prev.slice(0, 14),
      ]);
      setActiveTabRaw('phone');
    },
    [playClickTone, settings.nativeDialerHandoff]
  );

  const answerCall = useCallback(() => {
    playClickTone();
    // The call view opens once Android reports that the call has really been picked up
    if (!answerNativeCall()) {
      openNativePhoneApp();
      setIncomingCall(null);
    }
  }, [playClickTone]);

  const rejectCall = useCallback(() => {
    playClickTone();
    if (!rejectNativeCall()) openNativePhoneApp();
    setIncomingCall(null);
  }, [playClickTone]);

  const dismissIncomingCall = useCallback(() => {
    playClickTone();
    setIncomingCall(null);
  }, [playClickTone]);

  const endCall = useCallback(() => {
    playClickTone();
    // If this head unit does not let us hang up, bring up its own phone app to do it there
    if (isAndroidApk && !endNativeCall()) {
      openNativePhoneApp();
    }
    setActiveCall(null);
  }, [isAndroidApk, playClickTone]);

  const toggleCallFlag = useCallback(
    (flag: 'muted' | 'onHold' | 'privacyHandset') => {
      playClickTone();
      setActiveCall((prev) => {
        if (!prev) return null;
        const nextVal = !prev[flag];
        if (flag === 'privacyHandset' && nextVal) {
          transferNativeCallAudioToSpeaker();
        }
        return { ...prev, [flag]: nextVal };
      });
    },
    [playClickTone]
  );

  const transferCallToPhoneSpeaker = useCallback(() => {
    playClickTone();
    const ok = transferNativeCallAudioToSpeaker();
    setActiveCall((prev) => (prev ? { ...prev, privacyHandset: true } : null));
    return ok;
  }, [playClickTone]);

  // Nav helpers
  const updateNav = useCallback((patch: Partial<NavState>) => {
    setNav((prev) => ({ ...prev, ...patch }));
  }, []);

  const startRouteTo = useCallback(
    (poi: NavPOI) => {
      playClickTone();
      setNav((prev) => ({
        ...prev,
        activeDestination: poi,
        routeProgress: 0.05,
        drivingSim: !isAndroidApk,
      }));
    },
    [isAndroidApk, playClickTone]
  );

  const setMapDestination = useCallback(
    (dest: MapDestination | null) => {
      playClickTone();
      if (dest) {
        setSettings((prev) => ({ ...prev, recentPlaces: addRecentPlace(prev.recentPlaces, dest) }));
      }
      setNav((prev) => ({
        ...prev,
        activeMapDestination: dest,
        routeSummary: null,
        activeDestination: null,
        currentStreet: dest ? `Routing to ${dest.name}` : prev.currentStreet,
      }));
    },
    [playClickTone]
  );

  const setRouteSummary = useCallback((summary: RouteSummary | null) => {
    setNav((prev) => ({
      ...prev,
      routeSummary: summary,
    }));
  }, []);

  const cancelRoute = useCallback(() => {
    playClickTone();
    setNav((prev) => ({
      ...prev,
      activeDestination: null,
      activeMapDestination: null,
      routeSummary: null,
      routeProgress: 0,
    }));
  }, [playClickTone]);

  const requestRealGps = useCallback(() => {
    playClickTone();
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setNav((prev) => ({
          ...prev,
          gpsCoords: { lat, lon: lng },
          mapCenter: { lat, lng },
          speedMph:
            pos.coords.speed && pos.coords.speed >= 1.1
              ? Math.round(pos.coords.speed * 2.23694)
              : 0,
          drivingSim: false,
        }));
      },
      () => {
        // Silently keep current head-unit coordinates if browser denies permission
      }
    );
  }, [playClickTone]);

  const resetTrip = useCallback(() => {
    playClickTone();
    setTrip((prev) => ({
      distanceMeters: 0,
      startedAt: Date.now(),
      movingSeconds: 0,
      maxSpeedMph: 0,
      liveGpsActive: prev.liveGpsActive,
    }));
  }, [playClickTone]);

  const saveQuickPlace = useCallback(
    (slot: 'home' | 'work', dest: MapDestination | null) => {
      playClickTone();
      setSettings((prev) => ({
        ...prev,
        savedPlaces: {
          ...prev.savedPlaces,
          [slot]: dest,
        },
      }));
    },
    [playClickTone]
  );

  const startQuickPlaceRoute = useCallback(
    (slot: 'home' | 'work'): boolean => {
      const dest = settings.savedPlaces[slot];
      if (!dest) return false;
      setMapDestination(dest);
      setActiveTabRaw('nav');
      return true;
    },
    [settings.savedPlaces, setMapDestination]
  );

  const refreshWeather = useCallback(() => {
    playClickTone();
    setWeatherRefreshNonce((n) => n + 1);
  }, [playClickTone]);

  const setWeatherCity = useCallback(
    (name: string, lat: number, lng: number) => {
      playClickTone();
      setSettings((prev) => ({
        ...prev,
        weatherLocation: {
          name,
          lat,
          lng,
          useGps: false,
        },
      }));
    },
    [playClickTone]
  );

  const useGpsForWeather = useCallback(() => {
    playClickTone();
    setSettings((prev) => ({
      ...prev,
      weatherLocation: {
        ...prev.weatherLocation,
        useGps: true,
      },
    }));
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          setNav((prev) => ({
            ...prev,
            gpsCoords: { lat, lon: lng },
            mapCenter: { lat, lng },
          }));
          setWeatherRefreshNonce((n) => n + 1);
        },
        () => {
          setWeatherRefreshNonce((n) => n + 1);
        }
      );
    } else {
      setWeatherRefreshNonce((n) => n + 1);
    }
  }, [playClickTone]);

  // Android Apps launcher helpers
  const openNativeDspEq = useCallback((): boolean => {
    playClickTone();
    if (isAndroidApk) {
      return openNativeDspEqualizer();
    }
    return false;
  }, [isAndroidApk, playClickTone]);

  const runAutoStartNow = useCallback((): boolean => {
    playClickTone();
    setNativeAutoStartConfig({
      enabled: Boolean(settings.autoStartEnabled),
      packages: Array.isArray(settings.autoStartPackages) ? settings.autoStartPackages : [],
      returnToLauncher: Boolean(settings.autoStartReturnToLauncher),
      returnDelaySec: settings.autoStartReturnDelaySec ?? 4,
      resumeMedia: Boolean(settings.autoStartResumeMedia),
    });
    if (isAndroidApk) {
      return triggerNativeAutoStartNow();
    }
    return false;
  }, [
    isAndroidApk,
    playClickTone,
    settings.autoStartEnabled,
    settings.autoStartPackages,
    settings.autoStartReturnToLauncher,
    settings.autoStartReturnDelaySec,
    settings.autoStartResumeMedia,
  ]);

  const toggleAutoStartPackage = useCallback(
    (pkg: string) => {
      const clean = pkg.trim();
      if (!clean) return;
      playClickTone();
      setSettings((prev) => {
        const current = Array.isArray(prev.autoStartPackages) ? prev.autoStartPackages : [];
        if (current.includes(clean)) {
          return { ...prev, autoStartPackages: current.filter((p) => p !== clean) };
        }
        if (current.length >= 6) {
          return prev;
        }
        return { ...prev, autoStartPackages: [...current, clean] };
      });
    },
    [playClickTone]
  );

  const launchAndroidApp = useCallback(
    (app: AndroidAppItem) => {
      playClickTone();
      // For DSP Equalizer tile, prefer the real head-unit DSP app (e.g. com.qf.soundeffect)
      if (isRunningInAndroidApk() && app.module === 'equalizer' && openNativeDspEqualizer()) {
        return;
      }
      // Inside the Android Launcher APK, try launching the real installed Android package first
      if (isRunningInAndroidApk() && app.packageName && launchNativeAndroidPackage(app.packageName)) {
        return;
      }
      // The remaining modules are only samples for the browser preview
      if (isAndroidApk && !['weather', 'calculator', 'equalizer', 'phone-qr'].includes(app.module)) return;
      switch (app.module) {
        case 'nav':
          setActiveTabRaw('nav');
          setActiveAppModal(null);
          break;
        case 'audio-spotify':
          if (settings.enabledAudioSources.spotify) {
            setAudioSource('spotify');
            setIsPlaying(true);
          }
          setActiveTabRaw('audio');
          setActiveAppModal(null);
          break;
        case 'audio-fm':
          if (settings.enabledAudioSources.fm) {
            setAudioSource('fm');
          }
          setActiveTabRaw('audio');
          setActiveAppModal(null);
          break;
        case 'audio-bt':
          if (settings.enabledAudioSources.bluetooth) {
            setAudioSource('bluetooth');
            setIsPlaying(true);
          }
          setActiveTabRaw('audio');
          setActiveAppModal(null);
          break;
        case 'settings':
          setActiveTabRaw('settings');
          setActiveAppModal(null);
          break;
        default:
          setActiveAppModal(app.module);
          break;
      }
    },
    [isAndroidApk, playClickTone, settings.enabledAudioSources]
  );

  const visibleApps = useMemo(() => {
    const tiles =
      isAndroidApk && installedNativeApps.length > 0
        ? realAppTiles(apps, installedNativeApps, Boolean(nativeDspPackage))
        : apps;
    const ownTools: Record<string, string> = {
      'app-weather': t.apps.weatherTool,
      'app-calc': t.apps.fuelTool,
    };
    return tiles.map((tile) => {
      const name = tile.module === 'phone-qr' ? t.apps.qrTool : ownTools[tile.id];
      return name ? { ...tile, name } : tile;
    });
  }, [apps, installedNativeApps, isAndroidApk, nativeDspPackage, t]);

  const togglePinApp = useCallback(
    (id: string) => {
      playClickTone();
      setApps((prev) =>
        prev.map((a) => (a.id === id ? { ...a, pinnedToHome: !a.pinnedToHome } : a))
      );
    },
    [playClickTone]
  );

  const addAppFromList = useCallback(
    (entry: CatalogAppEntry) => {
      playClickTone();
      setApps((prev) => {
        const exists = prev.some(
          (a) => a.packageName.toLowerCase() === entry.packageName.toLowerCase()
        );
        if (exists) return prev;
        return [
          ...prev,
          {
            ...entry,
            id: `app-${entry.packageName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
            pinnedToHome: false,
          },
        ];
      });
    },
    [playClickTone]
  );

  const addCustomApp = useCallback(
    (name: string, packageName: string, category: AndroidAppItem['category'], module: BuiltinAppModule) => {
      playClickTone();
      const colors: Record<AndroidAppItem['category'], string> = {
        Navigation: '#0284c7',
        Media: '#16803c',
        Vehicle: '#c2410c',
        System: '#1e3a5f',
      };
      const newApp: AndroidAppItem = {
        id: `custom-${Date.now()}`,
        name: name.trim() || 'Custom App',
        packageName: packageName.trim() || 'com.android.custom',
        category,
        accentColor: colors[category],
        iconKey: 'smartphone',
        module,
        pinnedToHome: false,
      };
      setApps((prev) => [...prev, newApp]);
    },
    [playClickTone]
  );

  const removeApp = useCallback(
    (id: string) => {
      playClickTone();
      setApps((prev) => prev.filter((a) => a.id !== id));
    },
    [playClickTone]
  );

  const moveApp = useCallback(
    (id: string, placeOfId: string) => setApps((prev) => moveAppTo(prev, id, placeOfId)),
    []
  );

  const sortApps = useCallback(() => {
    playClickTone();
    // By the names on the screen: some tiles are saved under another one
    const names = new Map(visibleApps.map((app) => [app.id, app.name]));
    setApps((prev) => sortAppsByName(prev, lang, (app) => names.get(app.id) ?? app.name));
  }, [playClickTone, lang, visibleApps]);

  const updateSettings = useCallback(
    (patch: Partial<LauncherSettings>) => {
      if (
        'brightness' in patch ||
        'dayBrightness' in patch ||
        'nightBrightness' in patch ||
        'brightnessMode' in patch
      ) {
        userBrightnessEditRef.current = true;
      }
      playClickTone();
      setSettings((prev) => ({ ...prev, ...patch }));
    },
    [playClickTone]
  );

  const toggleAudioSourceEnabled = useCallback(
    (src: AudioSource) => {
      playClickTone();
      setSettings((prev) => {
        const current = prev.enabledAudioSources;
        const currentlyOn = current[src] !== false;
        const playable = playableAudioSources;
        // Keep at least one audio source enabled
        if (currentlyOn && !playable.some((id) => id !== src && current[id] !== false)) {
          return prev;
        }
        return {
          ...prev,
          enabledAudioSources: {
            ...current,
            [src]: !currentlyOn,
          },
        };
      });
    },
    [playClickTone, playableAudioSources]
  );

  const toggleDockTabVisible = useCallback(
    (tab: DockTabId) => {
      if (tab === 'settings') return; // Settings always remains accessible
      playClickTone();
      setSettings((prev) => {
        const current = prev.visibleDockTabs;
        const currentlyOn = current[tab] !== false;
        const visibleCount = DOCK_TAB_ORDER.filter((id) => current[id] !== false).length;
        if (currentlyOn && visibleCount <= 2) {
          return prev;
        }
        return {
          ...prev,
          visibleDockTabs: {
            ...current,
            [tab]: !currentlyOn,
            settings: true,
          },
        };
      });
    },
    [playClickTone]
  );

  const updateSound = useCallback(
    (patch: Partial<SoundSettings>) => {
      playClickTone();
      setSound((prev) => ({ ...prev, ...patch }));
    },
    [playClickTone]
  );

  const setDspBand = useCallback((index: number, val: number) => {
    setDspBands((prev) => prev.map((b, i) => (i === index ? Math.max(-10, Math.min(10, val)) : b)));
  }, []);

  const applyDspPreset = useCallback(
    (bands: number[]) => {
      playClickTone();
      setDspBands(bands);
    },
    [playClickTone]
  );

  const resetAllDefaults = useCallback(() => {
    playClickTone();
    setSettings(DEFAULT_SETTINGS);
    setClimate(DEFAULT_CLIMATE);
    setSound(DEFAULT_SOUND);
    setPresets(DEFAULT_PRESETS);
    setCustomNetRadioStations([]);
    setNetRadioStationId('rmf-fm');
    setNetRadioPresetIds(DEFAULT_NET_RADIO_PRESET_IDS);
    setNetRadioPreferredStreams({});
    setNetRadioNowPlaying(null);
    stopNetRadioStream();
    setApps(DEFAULT_ANDROID_APPS);
    setContacts(isAndroidApk ? [] : DEFAULT_CONTACTS);
    if (isAndroidApk) syncNativePhoneData();
    setDspBands([2, 3, 1, 0, -1, 0, 2, 3, 2, 1]);
    localStorage.removeItem(STORAGE_KEY);
  }, [isAndroidApk, playClickTone, stopNetRadioStream, syncNativePhoneData]);

  // Unit formatting helpers
  const formatTemp = useCallback(
    (tempF: number) => {
      if (tempF <= 59) return 'LO';
      if (tempF >= 86) return 'HI';
      if (settings.units === 'metric') {
        const c = Math.round(((tempF - 32) * 5) / 9);
        return `${c}°`;
      }
      return `${Math.round(tempF)}°`;
    },
    [settings.units]
  );

  const formatWeatherTemp = useCallback(
    (tempF: number) => {
      if (settings.units === 'metric') {
        const c = Math.round(((tempF - 32) * 5) / 9);
        return `${c}°`;
      }
      return `${Math.round(tempF)}°`;
    },
    [settings.units]
  );

  const formatSpeed = useCallback(
    (mph: number) => {
      if (settings.units === 'metric') {
        return { value: Math.round(mph * 1.60934), unit: 'km/h' };
      }
      return { value: Math.round(mph), unit: 'mph' };
    },
    [settings.units]
  );

  const formatDistance = useCallback(
    (miles: number) => {
      if (settings.units === 'metric') {
        return `${(miles * 1.60934).toFixed(1)} km`;
      }
      return `${miles.toFixed(1)} mi`;
    },
    [settings.units]
  );

  const selectAudioSource = useCallback((src: AudioSource) => {
    if (settings.enabledAudioSources[src] === false) return;
    playClickTone();
    if (isAndroidApk && src === 'fm') {
      if (fmRadioApp) launchNativeAndroidPackage(fmRadioApp.packageName);
      return;
    }
    setAudioSource(src);
    if (src === 'netradio') {
      startNetRadioStream(netRadioStationRef.current);
    }
  }, [fmRadioApp, isAndroidApk, playClickTone, settings.enabledAudioSources, startNetRadioStream]);

  const seekTrack = useCallback((sec: number) => {
    const clamped = Math.max(0, Math.min(currentTrack.durationSec, sec));
    if (useLiveNativeMedia) {
      seekNativeMediaTo(clamped);
      window.setTimeout(refreshNativeMediaNow, 250);
    } else {
      setTrackElapsedSec(clamped);
    }
  }, [currentTrack.durationSec, refreshNativeMediaNow, useLiveNativeMedia]);

  const selectTrack = useCallback((idx: number) => {
    playClickTone();
    setCurrentTrackIndex(idx);
    setTrackElapsedSec(0);
    setIsPlaying(true);
  }, [playClickTone]);

  const changeShuffle = useCallback((v: boolean) => {
    playClickTone();
    setShuffle(v);
  }, [playClickTone]);

  const changeRepeat = useCallback((v: boolean) => {
    playClickTone();
    setRepeat(v);
  }, [playClickTone]);

  const skipNativeQueueItem = useCallback((queueId: string) => {
    playClickTone();
    if (useLiveNativeMedia && queueId) {
      skipNativeMediaQueueItem(queueId);
      window.setTimeout(refreshNativeMediaNow, 250);
      window.setTimeout(refreshNativeMediaNow, 750);
    }
  }, [playClickTone, refreshNativeMediaNow, useLiveNativeMedia]);

  const openActiveMediaApp = useCallback(() => {
    playClickTone();
    const pkg = nativeMedia?.packageName || sourceAppPackage;
    if (pkg && isAndroidApk) {
      launchNativeAndroidPackage(pkg);
    }
  }, [isAndroidApk, nativeMedia?.packageName, playClickTone, sourceAppPackage]);

  const toggleTheme = useCallback(() => {
    if (isAutoTheme) setDarkOverride(!isDark);
    else updateSettings({ themeMode: isDark ? 'day' : 'night' });
  }, [isDark, isAutoTheme, updateSettings]);

  const canStartTunnelDemo = nav.speedMph <= MAX_DEMO_SPEED_MPH;
  useEffect(() => {
    if (isRunningDemo && (activeTab !== 'nav' || !canStartTunnelDemo)) stopDemo();
  }, [isRunningDemo, activeTab, canStartTunnelDemo, stopDemo]);
  const startTunnelDemo = useCallback(() => {
    if (!canStartTunnelDemo) return;
    startDemo();
    setActiveTabRaw('nav');
  }, [canStartTunnelDemo, startDemo]);
  const stopTunnelDemo = useCallback(() => {
    stopDemo();
    setActiveTabRaw('settings');
  }, [stopDemo]);

  const currentValue: LauncherContextValue = {
    activeTab,
    setActiveTab,
    openDockTab,
    isDark,
    toggleTheme,
    tunnelDemoStage: demo?.stage ?? null,
    canStartTunnelDemo,
    startTunnelDemo,
    stopTunnelDemo,
    lang,
    t,
    settings,
    effectiveUiScalePercent,
    shortLayout,
    effectiveBrightness,
    systemBrightness,
    openAndroidWriteSettings,
    updateSettings,
    toggleDockTabVisible,
    resetAllDefaults,
    volume,
    volumeMax,
    muted,
    volumeOverlayVisible,
    adjustVolume,
    setVolumeDirect,
    toggleMute,
    calmScreen,
    setCalmScreen,
    activeAppModal,
    setActiveAppModal,
    launchAndroidApp,
    audioSource,
    setAudioSource: selectAudioSource,
    toggleAudioSourceEnabled,
    isPlaying: effectiveIsPlaying,
    togglePlay,
    tracks: DEFAULT_TRACKS,
    currentTrackIndex,
    currentTrack,
    seekTrack,
    nextTrackOrStation,
    prevTrackOrStation,
    selectTrack,
    fmFreq,
    amFreq,
    tuneFm,
    tuneAm,
    presets,
    saveCurrentToPreset,
    stationInfo,
    netRadioStations: initialAllStations,
    activeNetRadioStation,
    activeNetRadioStream,
    netRadioPreferredStreams,
    netRadioPresetIds,
    netRadioStatus,
    netRadioNowPlaying,
    getNetRadioStationById,
    tuneNetRadio,
    addCustomNetRadioStation,
    removeCustomNetRadioStation,
    selectNetRadioStream,
    saveCurrentNetRadioPreset,
    shuffle,
    setShuffle: changeShuffle,
    repeat,
    setRepeat: changeRepeat,
    sound,
    updateSound,
    dspBands,
    setDspBand,
    applyDspPreset,
    nativeDspPackage,
    openNativeDspEq,
    runAutoStartNow,
    toggleAutoStartPackage,
    climate,
    carClimate,
    outsideTempF: carOutsideTempF ?? settings.outsideTempF,
    updateClimate,
    adjustTemp,
    isAndroidApk,
    phonePermissions,
    wifiStatus,
    cellularStatus,
    nativeMedia,
    nativeMediaHistory:
      sourcePackages.length > 0
        ? nativeMediaHistory.filter((item) => sourcePackages.includes(item.packageName))
        : nativeMediaHistory,
    skipNativeQueueItem,
    openActiveMediaApp,
    openAndroidMediaAccessSettings,
    syncNativePhoneData,
    requestAndroidPhonePermissions,
    openAndroidBluetoothSettings,
    openAndroidPhoneApp,
    devices,
    connectedDevice,
    isBluetoothOn,
    connectDevice,
    contacts,
    toggleFavoriteContact,
    recents,
    activeCall,
    incomingCall,
    answerCall,
    rejectCall,
    dismissIncomingCall,
    startCall,
    endCall,
    toggleCallFlag,
    transferCallToPhoneSpeaker,
    pois: DEFAULT_POIS,
    resetTrip,
    updateNav,
    startRouteTo,
    setMapDestination,
    setRouteSummary,
    cancelRoute,
    requestRealGps,
    saveQuickPlace,
    startQuickPlaceRoute,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    setWeatherCity,
    useGpsForWeather,
    apps: visibleApps,
    availableAudioSources,
    availableDockTabs,
    nothingPlaying,
    openOverlayPermission,
    installedNativeApps,
    getAppIconUrl,
    refreshInstalledApps,
    togglePinApp,
    addAppFromList,
    addCustomApp,
    removeApp,
    moveApp,
    sortApps,
    formatTemp,
    formatWeatherTemp,
    formatSpeed,
    formatDistance,
    playClickTone,
  };

  // The key set is fixed, so the values themselves can serve as the dependency list:
  // consumers re-render only when something in the context really changed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => currentValue, Object.values(currentValue));
  // Only what the screens show: the real position, route and trip stay untouched
  const navValue = useMemo(() => {
    if (!demo) return { nav, trip };
    const { lat, lng, headingDeg } = demo.car;
    const shown: NavState = {
      ...nav,
      gpsCoords: { lat, lon: lng },
      mapCenter: { lat, lng },
      headingDeg: headingDeg ?? 0,
      speedMph: DEMO_SPEED_MS * 2.23694,
      speedLimit: null,
      activeMapDestination: null,
      routeSummary: null,
    };
    return { nav: shown, trip };
  }, [nav, trip, demo]);

  return (
    <LauncherContext.Provider value={value}>
      <ClockContext.Provider value={now}>
        <NavContext.Provider value={navValue}>
          <PlaybackPositionContext.Provider value={effectiveElapsedSec}>
            {children}
          </PlaybackPositionContext.Provider>
        </NavContext.Provider>
      </ClockContext.Provider>
    </LauncherContext.Provider>
  );
};

export function useLauncher(): LauncherContextValue {
  const ctx = useContext(LauncherContext);
  if (!ctx) throw new Error('useLauncher must be used within LauncherProvider');
  return ctx;
}

/** Current time, updated once a minute. */
export function useClock(): Date {
  const ctx = useContext(ClockContext);
  if (!ctx) throw new Error('useClock must be used within LauncherProvider');
  return ctx;
}

/** Position, speed, route and trip data; changes with every GPS fix. */
export function useNav(): { nav: NavState; trip: TripComputerState } {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNav must be used within LauncherProvider');
  return ctx;
}

/** Elapsed seconds of the current track. */
export function usePlaybackPosition(): number {
  return useContext(PlaybackPositionContext);
}
