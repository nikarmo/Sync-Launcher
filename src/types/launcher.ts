export type TabId = 'home' | 'audio' | 'climate' | 'phone' | 'nav' | 'apps' | 'settings' | 'diagnostics';
export type ProjectionKind = 'android-auto' | 'carplay';
/** `projection` has no screen of its own: it starts ZLink or a similar app */
export type DockTabId = Exclude<TabId, 'home'> | 'projection';

/** `media` is whichever app plays now, taken from the notifications */
export type AudioSource = 'fm' | 'am' | 'netradio' | 'media' | 'spotify' | 'youtube' | 'ytmusic' | 'projection' | 'bluetooth' | 'usb';

export type InternetRadioCategory = 'pop' | 'rock' | 'talk' | 'chill';
export type InternetRadioStatus = 'idle' | 'connecting' | 'playing' | 'error';

export interface InternetRadioStream {
  id: string;
  label: string;
  codec: string;
  bitrateKbps: number;
  url: string;
}

export interface InternetRadioMetadataConfig {
  provider: 'rmfon' | 'eurozet' | 'smcloud' | 'icy';
  url?: string;
}

export interface InternetRadioNowPlaying {
  stationId: string;
  title: string;
  artist?: string;
  showName?: string;
  album?: string;
  coverUrl?: string;
  nextTrack?: string;
  updatedAt: number;
}

export interface InternetRadioStation {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  genre: string;
  city: string;
  category: InternetRadioCategory;
  logoUrl: string;
  streams: InternetRadioStream[];
  metadataApi: InternetRadioMetadataConfig;
  accentColor: string;
  isCustom?: boolean;
}

/** `sun` is `auto` that also dims the screen little by little with the sun */
export type ThemeMode = 'day' | 'night' | 'auto' | 'sun';
export type BrightnessMode = 'auto' | 'manual';
export type BrightnessController = 'app' | 'system';
export type SpeedLimitMode = 'off' | 'widgets' | 'topbar';
/** How the speed limit sign looks in the dark themes; by day it is white */
export type SignAtNight = 'white' | 'dimmed' | 'grey' | 'dark';
export type SkinVariant =
  | 'sync34'
  | 'sync34-my20'
  | 'sync34-my20-oled'
  | 'sync34-my20-navy-oled'
  | 'sync34-my20-black'
  | 'sync34-my20-black-navy'
  // Named after MY20 for the square glass buttons it shares with it
  | 'sync34-my20-sync4'
  | 'performance'
  | 'lincoln';
export type IconStyle = 'modern' | 'sync34' | 'sync34-my20' | 'sync-car';
export type MapProvider = 'google' | 'osm';
export type VolumeControlMode = 'internal' | 'system';
export type UiScaleOption = 'auto' | number;

/** Height of the top and bottom bars; `sync` has the proportions of Sync 3.4 */
/** 'sync' is the launcher's own pair of fonts, 'google' the one of Android Auto */
export type UiFont = 'sync' | 'google' | 'roboto';
export type BarHeight = 'low' | 'medium' | 'sync';
export type UnitSystem = 'imperial' | 'metric';
export type BootLogo = 'oval' | 'st' | 'raptor' | 'mustang' | 'bronco' | 'minimal';

export interface MediaTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  coverUrl: string;
  source: 'bluetooth' | 'spotify' | 'usb';
}

export interface RadioPreset {
  slot: number;
  band: 'fm' | 'am';
  frequency: number;
  callsign: string;
  genre: string;
}

export interface SoundSettings {
  bass: number; // -7 to +7
  mid: number; // -7 to +7
  treble: number; // -7 to +7
  balance: number; // -7 (left) to +7 (right)
  fade: number; // -7 (rear) to +7 (front)
  speedComp: 'off' | 'low' | 'medium' | 'high';
  occupancy: 'all' | 'driver';
}

export interface ClimateState {
  power: boolean;
  auto: boolean;
  ac: boolean;
  maxAc: boolean;
  dual: boolean;
  recirculate: boolean;
  frontDefrost: boolean;
  rearDefrost: boolean;
  driverTempF: number; // 60 to 85 (59 = LO, 86 = HI)
  passengerTempF: number;
  fanSpeed: number; // 0 to 7
  ventWindshield: boolean;
  ventFace: boolean;
  ventFloor: boolean;
  driverSeatHeat: 0 | 1 | 2 | 3;
  driverSeatCool: 0 | 1 | 2 | 3;
  passengerSeatHeat: 0 | 1 | 2 | 3;
  passengerSeatCool: 0 | 1 | 2 | 3;
  heatedWheel: boolean;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  label: string;
  favorite: boolean;
}

export interface CallRecord {
  id: string;
  name: string;
  phone: string;
  type: 'incoming' | 'outgoing' | 'missed';
  timeLabel: string;
}

export interface IncomingCall {
  name: string;
  phone: string;
}

export interface ActiveCall {
  name: string;
  phone: string;
  startedAt: number;
  muted: boolean;
  onHold: boolean;
  privacyHandset: boolean;
}

export interface NavPOI {
  id: string;
  name: string;
  category: 'home' | 'work' | 'fuel' | 'coffee' | 'parking' | 'ev';
  address: string;
  x: number; // map coordinate 0..1000
  y: number; // map coordinate 0..1000
  distanceMi: number;
  etaMin: number;
}

export interface MapDestination {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
}

export interface RecentPlace extends MapDestination {
  /** The driver gave it a name of their own */
  renamed?: boolean;
}

export interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
}

export interface NavState {
  carX: number;
  carY: number;
  headingDeg: number;
  speedMph: number;
  currentStreet: string;
  zoom: number; // 0.7 to 2.2 (canvas)
  mapZoom: number; // 4 to 20 (Google Maps)
  mapCenter: { lat: number; lng: number };
  drivingSim: boolean;
  activeDestination: NavPOI | null;
  activeMapDestination: MapDestination | null;
  routeSummary: RouteSummary | null;
  routeProgress: number; // 0 to 1
  gpsCoords: { lat: number; lon: number } | null;
  speedLimit: {
    limitKmh: number;
    roadName: string;
    isEstimated: boolean;
  } | null;
}

export type BuiltinAppModule =
  | 'obd2'
  | 'equalizer'
  | 'weather'
  | 'dashcam'
  | 'zlink'
  | 'calculator'
  | 'phone-qr'
  | 'nav'
  | 'audio-spotify'
  | 'audio-fm'
  | 'audio-bt'
  | 'settings';

export interface AndroidAppItem {
  id: string;
  name: string;
  packageName: string;
  category: 'Navigation' | 'Media' | 'Vehicle' | 'System';
  accentColor: string;
  iconKey: string;
  module: BuiltinAppModule;
  pinnedToHome: boolean;
}

export interface PairedDevice {
  id: string;
  name: string;
  battery: number;
  /** The phone told only one of six levels, see phoneBatteryText */
  batteryIsCoarse?: boolean;
  signal: number; // 1..4
  connected: boolean;
  audioProfile: boolean;
  phoneProfile: boolean;
}

export type HomeLeftWidget = 'navi' | 'weather';
export type AppLanguage = 'pl' | 'en';

export interface WeatherLocationPreference {
  name: string;
  lat: number;
  lng: number;
  useGps: boolean;
}

export interface SavedPlaces {
  home: MapDestination | null;
  work: MapDestination | null;
}

export interface TripComputerState {
  distanceMeters: number;
  startedAt: number;
  movingSeconds: number;
  maxSpeedMph: number;
  liveGpsActive: boolean;
}

export type AppTiles = Record<'homeFrames' | 'homeNames' | 'menuFrames' | 'menuNames', boolean>;

export interface LauncherSettings {
  language: AppLanguage;
  themeMode: ThemeMode;
  /** Night colours in tunnels, when `themeMode` is `auto` or `sun` */
  tunnelDim: boolean;
  /** Android and the other apps turn dark and light together with the launcher */
  darkAndroid: boolean;
  /** Floating button that saves pictures of the launcher, for checking it on a real head unit */
  screenshotButton: boolean;
  voiceGuidance: boolean;
  skin: SkinVariant;
  brightness: number; // 0 to 100 (manual)
  brightnessMode: BrightnessMode;
  brightnessController: BrightnessController;
  dayBrightness: number; // 0 to 100 (auto daytime)
  nightBrightness: number; // 0 to 100 (auto nighttime, default 0%)
  clock24h: boolean;
  units: UnitSystem;
  touchBeep: boolean;
  bootLogo: BootLogo;
  /** From the weather forecast, see outsideTempF of the context for the one to show */
  outsideTempF: number;
  /** The top bar shows the temperature outside, or what it feels like by the forecast */
  topBarFeelsLike: boolean;
  wifiConnected: boolean;
  wifiSsid: string;
  nativeDialerHandoff: boolean;
  preview1024x600: boolean;
  homeLeftWidget: HomeLeftWidget;
  weatherLocation: WeatherLocationPreference;
  savedPlaces: SavedPlaces;
  /** Destinations, newest first */
  recentPlaces: RecentPlace[];
  adaptiveTempLine: boolean;
  showClimateTemps: boolean;
  /** Keep the Climate tab in the dock even before the car reports any climate data */
  showClimateTab: boolean;
  /** Show the climate for a moment after it was changed on the car's panel */
  climatePopup: boolean;
  /** Show which doors are open */
  doorsPopup: boolean;
  /** Pause and mute the music when a door is opened */
  doorQuiet: boolean;
  /** Play what the open door has paused once the doors are closed */
  doorQuietResume: boolean;
  /** The cover and the station logo to the right of the title instead of the left */
  coverOnRight: boolean;
  /** Internet radio shows the cover of the song instead of the logo of the station */
  radioShowsCover: boolean;
  /** Brighter texts in the dark themes, as in Android Auto */
  brightText: boolean;
  /** Lamp in the top bar while the headlights are on */
  headlightsLamp: boolean;
  /** Remind to turn on the headlights after moving off without them */
  headlightsReminder: boolean;
  /** The speed above which it comes */
  headlightsReminderKmh: number;
  /** Chime when a car warning or the headlights reminder appears */
  warningSound: boolean;
  /** Weak or not charged battery, and doors open while driving */
  carWarnings: boolean;
  /** Show all of these also on top of other apps; needs the Android permission for that */
  carPopupsOverApps: boolean;
  speedLimitMode: SpeedLimitMode;
  signAtNight: SignAtNight;
  iconStyle: IconStyle;
  dockSlideAnimation: boolean;
  dockSlideDurationMs: number;
  homeContactsCollapsed: boolean;
  mapProvider: MapProvider;
  volumeControlMode: VolumeControlMode;
  /** Whose mobile signal the top bar shows: of the SIM in the head unit or of the connected phone */
  signalSource: 'radio' | 'phone';
  /** Show the volume on top of other apps too; needs the Android permission for that */
  volumeOverApps: boolean;
  uiScale: UiScaleOption;
  barHeight: BarHeight;
  uiFont: UiFont;
  topBarFont: UiFont;
  enabledAudioSources: Record<AudioSource, boolean>;
  visibleDockTabs: Record<DockTabId, boolean>;
  homeHidePhoneCard: boolean;
  /** Very low screens show either favourite contacts or app shortcuts on Home */
  homeQuickTile: 'contacts' | 'apps';
  /** Open apps from the map in a floating window instead of full screen */
  homeAppsInWindow: boolean;
  /** Frames and names of the app tiles on Home (and in its list over the map) and in Apps; never frames beside an app window */
  appTiles: AppTiles;
  /** How the tiles on Home and in Apps open them: over everything, or in a window between the bars */
  appsOpenAs: 'full' | 'wide' | 'half';
  /** An open app window also takes the place of the top bar */
  hideTopBarBesideWindow: boolean;
  /** Name and icon of the `projection` button; the app it opens does both */
  projectionKind: ProjectionKind;
  /** Half of the Navigation screen used by a floating app window. */
  appWindowSide: 'left' | 'right';
  /** Turned with the car, north up, or turned and tilted */
  mapView: '2d-heading' | '2d-north' | '3d';
  /** Look of the map by day: the usual colourful pictures, or a calm light map */
  dayMap: 'classic' | 'light';
  /** Look of the map at night: the day map darkened, or a map made dark */
  nightMap: 'dimmed' | 'black' | 'navy';
  /** The car on maps that turn: flat with a white edge, flat and sharp, or the first one, which is solid */
  carArrow: 'flat' | 'sharp' | 'classic';
  resumeRadioAfterIgnition: boolean;
  /** How far above the limit still counts as fine */
  overspeedToleranceKmh: number;
  overspeedSound: boolean;
  autoSwitchCallToSpeaker: boolean;
  autoStartEnabled: boolean;
  autoStartPackages: string[];
  autoStartReturnToLauncher: boolean;
  autoStartReturnDelaySec: number;
  autoStartResumeMedia: boolean;
}
