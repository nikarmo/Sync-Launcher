import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveCall,
  AndroidAppItem,
  AppLanguage,
  AudioSource,
  BuiltinAppModule,
  CallRecord,
  ClimateState,
  Contact,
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
} from '../types/launcher';
import { TRANSLATIONS, TranslationBundle } from '../i18n/translations';
import {
  AM_STATIONS,
  DEFAULT_ANDROID_APPS,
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
  FM_STATIONS,
} from '../data/defaults';
import {
  adjustNativeAndroidVolume,
  dialViaNativeAndroid,
  getInstalledNativeAndroidApps,
  getNativeBluetoothDevices,
  getNativeCallLog,
  getNativeCellularStatus,
  getNativeContacts,
  getNativeMediaSession,
  getNativePhonePermissions,
  getNativeWifiStatus,
  isRunningInAndroidApk,
  launchNativeAndroidPackage,
  NativeAndroidAppInfo,
  NativeCellularStatus,
  NativeMediaSession,
  NativePhonePermissions,
  NativeWifiStatus,
  openNativeBluetoothSettings,
  openNativeMediaAccessSettings,
  openNativePhoneApp,
  requestNativePhonePermissions,
  seekNativeMediaTo,
  sendNativeMediaAction,
  setNativeAndroidBrightness,
} from '../utils/androidBridge';
import { CatalogAppEntry } from '../data/appCatalog';
import { fetchOpenMeteoWeather, LiveWeatherData } from '../services/openMeteo';

const STORAGE_KEY = 'sync3_headunit_state_v1';

interface PersistedSlice {
  settings: LauncherSettings;
  climate: ClimateState;
  sound: SoundSettings;
  presets: RadioPreset[];
  apps: AndroidAppItem[];
  contacts: Contact[];
  dspBands: number[];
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

interface LauncherContextValue {
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  now: Date;
  isDark: boolean;

  // Settings & i18n
  lang: AppLanguage;
  t: TranslationBundle;
  settings: LauncherSettings;
  updateSettings: (patch: Partial<LauncherSettings>) => void;
  resetAllDefaults: () => void;

  // Volume & Overlays
  volume: number;
  muted: boolean;
  volumeOverlayVisible: boolean;
  adjustVolume: (delta: number) => void;
  setVolumeDirect: (val: number) => void;
  toggleMute: () => void;
  calmScreen: boolean;
  setCalmScreen: (val: boolean) => void;
  reverseCamOpen: boolean;
  setReverseCamOpen: (val: boolean) => void;
  activeAppModal: BuiltinAppModule | null;
  setActiveAppModal: (mod: BuiltinAppModule | null) => void;
  launchAndroidApp: (app: AndroidAppItem) => void;

  // Audio
  audioSource: AudioSource;
  setAudioSource: (src: AudioSource) => void;
  isPlaying: boolean;
  togglePlay: () => void;
  tracks: MediaTrack[];
  currentTrackIndex: number;
  currentTrack: MediaTrack;
  trackElapsedSec: number;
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
  shuffle: boolean;
  setShuffle: (v: boolean) => void;
  repeat: boolean;
  setRepeat: (v: boolean) => void;
  sound: SoundSettings;
  updateSound: (patch: Partial<SoundSettings>) => void;
  dspBands: number[];
  setDspBand: (index: number, val: number) => void;
  applyDspPreset: (bands: number[]) => void;

  // Climate
  climate: ClimateState;
  updateClimate: (patch: Partial<ClimateState>) => void;
  adjustTemp: (zone: 'driver' | 'passenger', delta: number) => void;

  // Phone & Connectivity
  isAndroidApk: boolean;
  phonePermissions: NativePhonePermissions;
  wifiStatus: NativeWifiStatus;
  cellularStatus: NativeCellularStatus;
  nativeMedia: NativeMediaSession | null;
  openAndroidMediaAccessSettings: () => void;
  syncNativePhoneData: () => void;
  requestAndroidPhonePermissions: () => void;
  openAndroidBluetoothSettings: () => void;
  openAndroidPhoneApp: () => void;
  devices: PairedDevice[];
  connectedDevice: PairedDevice | null;
  connectDevice: (id: string) => void;
  contacts: Contact[];
  toggleFavoriteContact: (id: string) => void;
  recents: CallRecord[];
  activeCall: ActiveCall | null;
  startCall: (name: string, phone: string) => void;
  endCall: () => void;
  toggleCallFlag: (flag: 'muted' | 'onHold' | 'privacyHandset') => void;

  // Navigation
  nav: NavState;
  pois: NavPOI[];
  updateNav: (patch: Partial<NavState>) => void;
  startRouteTo: (poi: NavPOI) => void;
  setMapDestination: (dest: MapDestination | null) => void;
  setRouteSummary: (summary: RouteSummary | null) => void;
  cancelRoute: () => void;
  requestRealGps: () => void;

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
  refreshInstalledApps: () => void;
  togglePinApp: (id: string) => void;
  addAppFromList: (entry: CatalogAppEntry) => void;
  addCustomApp: (name: string, packageName: string, category: AndroidAppItem['category'], module: BuiltinAppModule) => void;
  removeApp: (id: string) => void;

  // Helpers
  formatTemp: (tempF: number) => string;
  formatWeatherTemp: (tempF: number) => string;
  formatSpeed: (mph: number) => { value: number; unit: string };
  formatDistance: (miles: number) => string;
  playClickTone: () => void;
}

const LauncherContext = createContext<LauncherContextValue | null>(null);

export const LauncherProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersisted(), []);

  const [activeTab, setActiveTabRaw] = useState<TabId>('home');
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
    };
  });
  const [climate, setClimate] = useState<ClimateState>({
    ...DEFAULT_CLIMATE,
    ...(persisted.climate ?? {}),
  });
  const [sound, setSound] = useState<SoundSettings>({
    ...DEFAULT_SOUND,
    ...(persisted.sound ?? {}),
  });
  const [presets, setPresets] = useState<RadioPreset[]>(persisted.presets ?? DEFAULT_PRESETS);
  const [apps, setApps] = useState<AndroidAppItem[]>(persisted.apps ?? DEFAULT_ANDROID_APPS);
  const [installedNativeApps, setInstalledNativeApps] = useState<NativeAndroidAppInfo[]>([]);
  const [contacts, setContacts] = useState<Contact[]>(persisted.contacts ?? DEFAULT_CONTACTS);
  const [dspBands, setDspBands] = useState<number[]>(
    persisted.dspBands ?? [2, 3, 1, 0, -1, 0, 2, 3, 2, 1]
  );

  // Volume & overlays
  const [volume, setVolume] = useState<number>(14);
  const [muted, setMuted] = useState<boolean>(false);
  const [volumeOverlayVisible, setVolumeOverlayVisible] = useState<boolean>(false);
  const volumeTimerRef = useRef<number | null>(null);
  const [calmScreen, setCalmScreen] = useState<boolean>(false);
  const [reverseCamOpen, setReverseCamOpen] = useState<boolean>(false);
  const [activeAppModal, setActiveAppModal] = useState<BuiltinAppModule | null>(null);

  // Audio state
  const [audioSource, setAudioSource] = useState<AudioSource>('spotify');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [trackElapsedSec, setTrackElapsedSec] = useState<number>(74);
  const [fmFreq, setFmFreq] = useState<number>(101.1);
  const [amFreq, setAmFreq] = useState<number>(760);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeat, setRepeat] = useState<boolean>(false);

  // Phone state
  const isAndroidApk = useMemo(() => isRunningInAndroidApk(), []);
  const [phonePermissions, setPhonePermissions] = useState<NativePhonePermissions>({
    contacts: false,
    callLog: false,
    bluetooth: false,
    callPhone: false,
    phoneState: false,
    mediaListener: false,
  });
  const [nativeWifiStatus, setNativeWifiStatus] = useState<NativeWifiStatus | null>(null);
  const [nativeCellularStatus, setNativeCellularStatus] = useState<NativeCellularStatus | null>(null);
  const [nativeMedia, setNativeMedia] = useState<NativeMediaSession | null>(null);
  const [devices, setDevices] = useState<PairedDevice[]>(DEFAULT_DEVICES);
  const [recents, setRecents] = useState<CallRecord[]>(DEFAULT_RECENTS);
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);

  // Navigation state
  const [nav, setNav] = useState<NavState>({
    carX: 520,
    carY: 520,
    headingDeg: 0,
    speedMph: 38,
    currentStreet: 'Woodward Ave N',
    zoom: 1.15,
    mapZoom: 14,
    mapCenter: DEFAULT_MAP_CENTER,
    viewMode: '2d-heading',
    voiceGuidance: true,
    drivingSim: true,
    activeDestination: null,
    activeMapDestination: null,
    routeSummary: null,
    routeProgress: 0,
    gpsCoords: null,
  });

  // Live Open-Meteo weather state
  const [weather, setWeather] = useState<LiveWeatherData | null>(null);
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

  const setActiveTab = useCallback(
    (tab: TabId) => {
      playClickTone();
      setActiveTabRaw(tab);
      setActiveAppModal(null);
    },
    [playClickTone]
  );

  // Clock tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Theme computation & DOM class sync
  const isDark = useMemo(() => {
    if (settings.themeMode === 'night') return true;
    if (settings.themeMode === 'day') return false;
    const hr = now.getHours();
    return hr < 7 || hr >= 19;
  }, [settings.themeMode, now]);

  const lang: AppLanguage = settings.language === 'en' ? 'en' : 'pl';
  const t = useMemo(() => TRANSLATIONS[lang], [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-skin', settings.skin);
    root.lang = lang;
  }, [isDark, settings.skin, lang]);

  // Sync hardware brightness & discover installed apps when running inside the Android Launcher APK
  useEffect(() => {
    setNativeAndroidBrightness(settings.brightness);
  }, [settings.brightness]);

  const refreshInstalledApps = useCallback(() => {
    if (!isAndroidApk) return;
    const nativeApps = getInstalledNativeAndroidApps();
    nativeApps.sort((a, b) => a.name.localeCompare(b.name));
    setInstalledNativeApps(nativeApps);
  }, [isAndroidApk]);

  useEffect(() => {
    refreshInstalledApps();
  }, [refreshInstalledApps]);

  // Auto-acquire GPS once on startup when GPS weather is enabled
  useEffect(() => {
    if (!settings.weatherLocation.useGps || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5));
        const lng = Number(pos.coords.longitude.toFixed(5));
        setNav((prev) => ({
          ...prev,
          gpsCoords: { lat, lon: lng },
          mapCenter: { lat, lng },
        }));
      },
      () => {
        // Keep fallback location if geolocation permission is denied
      },
      { timeout: 8000, maximumAge: 300000 }
    );
  }, [settings.weatherLocation.useGps]);

  // Fetch live Open-Meteo weather whenever location changes, on manual refresh, or every 15 min
  const activeWeatherLat =
    settings.weatherLocation.useGps && nav.gpsCoords
      ? nav.gpsCoords.lat
      : settings.weatherLocation.lat;
  const activeWeatherLng =
    settings.weatherLocation.useGps && nav.gpsCoords
      ? nav.gpsCoords.lon
      : settings.weatherLocation.lng;
  const activeWeatherName =
    settings.weatherLocation.useGps && nav.gpsCoords
      ? `${t.common.currentGps} (${nav.gpsCoords.lat.toFixed(2)}, ${nav.gpsCoords.lon.toFixed(2)})`
      : settings.weatherLocation.name;

  useEffect(() => {
    let cancelled = false;

    const loadWeather = async () => {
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
        setSettings((prev) =>
          prev.outsideTempF === data.current.tempF
            ? prev
            : { ...prev, outsideTempF: data.current.tempF }
        );
      } catch (err: unknown) {
        if (cancelled) return;
        setWeatherError(err instanceof Error ? err.message : 'Unable to reach Open-Meteo');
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

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [activeWeatherLat, activeWeatherLng, activeWeatherName, settings.clock24h, lang, weatherRefreshNonce]);

  // Sync real Android Bluetooth devices, Wi-Fi, SIM cellular, live MediaSession, Contacts, and Call Log
  const refreshNativeMediaNow = useCallback(() => {
    if (!isAndroidApk) return;
    const media = getNativeMediaSession();
    if (media) {
      setNativeMedia(media);
    }
  }, [isAndroidApk]);

  const syncNativePhoneData = useCallback(() => {
    if (!isAndroidApk) return;
    const perms = getNativePhonePermissions();
    setPhonePermissions(perms);

    const wifi = getNativeWifiStatus();
    if (wifi) {
      setNativeWifiStatus(wifi);
      setSettings((prev) =>
        prev.wifiConnected === wifi.connected && prev.wifiSsid === (wifi.ssid || prev.wifiSsid)
          ? prev
          : {
              ...prev,
              wifiConnected: wifi.connected,
              wifiSsid: wifi.ssid || prev.wifiSsid,
            }
      );
    }

    const cell = getNativeCellularStatus();
    if (cell) {
      setNativeCellularStatus(cell);
    }

    refreshNativeMediaNow();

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

  useEffect(() => {
    if (!isAndroidApk) return;
    syncNativePhoneData();
    const handleNativeUpdate = () => {
      syncNativePhoneData();
    };
    window.addEventListener('sync3-android-phone-updated', handleNativeUpdate);
    const statusPollId = window.setInterval(() => {
      const wifi = getNativeWifiStatus();
      if (wifi) setNativeWifiStatus(wifi);
      const cell = getNativeCellularStatus();
      if (cell) setNativeCellularStatus(cell);
      if (getNativePhonePermissions().bluetooth) {
        setDevices(getNativeBluetoothDevices());
      }
    }, 15000);
    const mediaPollId = window.setInterval(() => {
      refreshNativeMediaNow();
    }, 2000);
    return () => {
      window.removeEventListener('sync3-android-phone-updated', handleNativeUpdate);
      window.clearInterval(statusPollId);
      window.clearInterval(mediaPollId);
    };
  }, [isAndroidApk, syncNativePhoneData, refreshNativeMediaNow]);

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
        contacts,
        dspBands,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slice));
    } catch {
      // Storage quota ignored
    }
  }, [settings, climate, sound, presets, apps, contacts, dspBands]);

  // Media playback timer & live Android MediaSession projection
  const demoTrack = DEFAULT_TRACKS[currentTrackIndex] ?? DEFAULT_TRACKS[0];
  const useLiveNativeMedia =
    isAndroidApk && Boolean(nativeMedia?.active) && audioSource !== 'fm' && audioSource !== 'am';

  const currentTrack: MediaTrack = useMemo(() => {
    if (useLiveNativeMedia && nativeMedia) {
      return {
        id: `native-${nativeMedia.packageName}-${nativeMedia.title}`,
        title: nativeMedia.title || 'Now Playing',
        artist: nativeMedia.artist || nativeMedia.appName || 'Android Media',
        album: nativeMedia.album || nativeMedia.appName || '',
        durationSec: nativeMedia.durationSec > 0 ? nativeMedia.durationSec : 180,
        coverUrl: nativeMedia.artworkDataUrl || demoTrack.coverUrl,
        source: audioSource === 'bluetooth' ? 'bluetooth' : audioSource === 'usb' ? 'usb' : 'spotify',
      };
    }
    return demoTrack;
  }, [useLiveNativeMedia, nativeMedia, demoTrack, audioSource]);

  const effectiveIsPlaying = useLiveNativeMedia && nativeMedia ? nativeMedia.isPlaying : isPlaying;
  const effectiveElapsedSec =
    useLiveNativeMedia && nativeMedia
      ? Math.min(currentTrack.durationSec, nativeMedia.positionSec)
      : trackElapsedSec;

  useEffect(() => {
    if (useLiveNativeMedia) return;
    if (!isPlaying || audioSource === 'fm' || audioSource === 'am' || activeCall) return;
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
  }, [useLiveNativeMedia, isPlaying, audioSource, activeCall, demoTrack.durationSec, repeat, shuffle]);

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

  // Volume controls + keyboard shortcuts (steering wheel buttons simulation)
  const showVolumeRing = useCallback(() => {
    setVolumeOverlayVisible(true);
    if (volumeTimerRef.current) {
      window.clearTimeout(volumeTimerRef.current);
    }
    volumeTimerRef.current = window.setTimeout(() => {
      setVolumeOverlayVisible(false);
    }, 2200);
  }, []);

  const adjustVolume = useCallback(
    (delta: number) => {
      setMuted(false);
      setVolume((v) => Math.max(0, Math.min(30, v + delta)));
      adjustNativeAndroidVolume(delta);
      showVolumeRing();
    },
    [showVolumeRing]
  );

  const setVolumeDirect = useCallback(
    (val: number) => {
      setMuted(false);
      setVolume(Math.max(0, Math.min(30, val)));
      showVolumeRing();
    },
    [showVolumeRing]
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => !m);
    showVolumeRing();
  }, [showVolumeRing]);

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
  }, [audioSource, fmFreq, amFreq, shuffle, isAndroidApk, refreshNativeMediaNow, playClickTone]);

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
    } else if (isAndroidApk) {
      sendNativeMediaAction('previous');
      window.setTimeout(refreshNativeMediaNow, 260);
    } else {
      setCurrentTrackIndex((idx) => (idx - 1 + DEFAULT_TRACKS.length) % DEFAULT_TRACKS.length);
      setTrackElapsedSec(0);
      setIsPlaying(true);
    }
  }, [audioSource, fmFreq, amFreq, isAndroidApk, refreshNativeMediaNow, playClickTone]);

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
      const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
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
    [now, playClickTone, settings.nativeDialerHandoff]
  );

  const endCall = useCallback(() => {
    playClickTone();
    setActiveCall(null);
  }, [playClickTone]);

  const toggleCallFlag = useCallback(
    (flag: 'muted' | 'onHold' | 'privacyHandset') => {
      playClickTone();
      setActiveCall((prev) => (prev ? { ...prev, [flag]: !prev[flag] } : null));
    },
    [playClickTone]
  );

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
        drivingSim: true,
      }));
    },
    [playClickTone]
  );

  const setMapDestination = useCallback(
    (dest: MapDestination | null) => {
      playClickTone();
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
          speedMph: pos.coords.speed ? Math.round(pos.coords.speed * 2.237) : prev.speedMph,
        }));
      },
      () => {
        // Silently keep current head-unit coordinates if browser denies permission
      }
    );
  }, [playClickTone]);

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
  const launchAndroidApp = useCallback(
    (app: AndroidAppItem) => {
      playClickTone();
      // Inside the Android Launcher APK, try launching the real installed Android package first
      if (isRunningInAndroidApk() && app.packageName && launchNativeAndroidPackage(app.packageName)) {
        return;
      }
      switch (app.module) {
        case 'nav':
          setActiveTabRaw('nav');
          setActiveAppModal(null);
          break;
        case 'audio-spotify':
          setAudioSource('spotify');
          setIsPlaying(true);
          setActiveTabRaw('audio');
          setActiveAppModal(null);
          break;
        case 'audio-fm':
          setAudioSource('fm');
          setActiveTabRaw('audio');
          setActiveAppModal(null);
          break;
        case 'audio-bt':
          setAudioSource('bluetooth');
          setIsPlaying(true);
          setActiveTabRaw('audio');
          setActiveAppModal(null);
          break;
        case 'reverse-cam':
          setReverseCamOpen(true);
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
    [playClickTone]
  );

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

  const updateSettings = useCallback(
    (patch: Partial<LauncherSettings>) => {
      playClickTone();
      setSettings((prev) => ({ ...prev, ...patch }));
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
    setApps(DEFAULT_ANDROID_APPS);
    setContacts(DEFAULT_CONTACTS);
    setDspBands([2, 3, 1, 0, -1, 0, 2, 3, 2, 1]);
    localStorage.removeItem(STORAGE_KEY);
  }, [playClickTone]);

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

  const value: LauncherContextValue = {
    activeTab,
    setActiveTab,
    now,
    isDark,
    lang,
    t,
    settings,
    updateSettings,
    resetAllDefaults,
    volume,
    muted,
    volumeOverlayVisible,
    adjustVolume,
    setVolumeDirect,
    toggleMute,
    calmScreen,
    setCalmScreen,
    reverseCamOpen,
    setReverseCamOpen,
    activeAppModal,
    setActiveAppModal,
    launchAndroidApp,
    audioSource,
    setAudioSource: (src) => {
      playClickTone();
      setAudioSource(src);
    },
    isPlaying: effectiveIsPlaying,
    togglePlay: () => {
      playClickTone();
      if (isAndroidApk && audioSource !== 'fm' && audioSource !== 'am') {
        sendNativeMediaAction('toggle');
        window.setTimeout(refreshNativeMediaNow, 260);
      } else {
        setIsPlaying((p) => !p);
      }
    },
    tracks: DEFAULT_TRACKS,
    currentTrackIndex,
    currentTrack,
    trackElapsedSec: effectiveElapsedSec,
    seekTrack: (sec) => {
      const clamped = Math.max(0, Math.min(currentTrack.durationSec, sec));
      if (useLiveNativeMedia) {
        seekNativeMediaTo(clamped);
        window.setTimeout(refreshNativeMediaNow, 250);
      } else {
        setTrackElapsedSec(clamped);
      }
    },
    nextTrackOrStation,
    prevTrackOrStation,
    selectTrack: (idx) => {
      playClickTone();
      setCurrentTrackIndex(idx);
      setTrackElapsedSec(0);
      setIsPlaying(true);
    },
    fmFreq,
    amFreq,
    tuneFm,
    tuneAm,
    presets,
    saveCurrentToPreset,
    stationInfo,
    shuffle,
    setShuffle: (v) => {
      playClickTone();
      setShuffle(v);
    },
    repeat,
    setRepeat: (v) => {
      playClickTone();
      setRepeat(v);
    },
    sound,
    updateSound,
    dspBands,
    setDspBand,
    applyDspPreset,
    climate,
    updateClimate,
    adjustTemp,
    isAndroidApk,
    phonePermissions,
    wifiStatus,
    cellularStatus,
    nativeMedia,
    openAndroidMediaAccessSettings,
    syncNativePhoneData,
    requestAndroidPhonePermissions,
    openAndroidBluetoothSettings,
    openAndroidPhoneApp,
    devices,
    connectedDevice,
    connectDevice,
    contacts,
    toggleFavoriteContact,
    recents,
    activeCall,
    startCall,
    endCall,
    toggleCallFlag,
    nav,
    pois: DEFAULT_POIS,
    updateNav,
    startRouteTo,
    setMapDestination,
    setRouteSummary,
    cancelRoute,
    requestRealGps,
    weather,
    weatherLoading,
    weatherError,
    refreshWeather,
    setWeatherCity,
    useGpsForWeather,
    apps,
    installedNativeApps,
    refreshInstalledApps,
    togglePinApp,
    addAppFromList,
    addCustomApp,
    removeApp,
    formatTemp,
    formatWeatherTemp,
    formatSpeed,
    formatDistance,
    playClickTone,
  };

  return <LauncherContext.Provider value={value}>{children}</LauncherContext.Provider>;
};

export function useLauncher(): LauncherContextValue {
  const ctx = useContext(LauncherContext);
  if (!ctx) throw new Error('useLauncher must be used within LauncherProvider');
  return ctx;
}
