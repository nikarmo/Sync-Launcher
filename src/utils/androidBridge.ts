import { isNavigationApp } from '../data/appCatalog';
import { DEFAULT_VOLUME_MAX } from '../data/defaults';
import { shortDeviceName } from '../lib/deviceName';
import {
  CallRecord,
  Contact,
  InternetRadioStation,
  InternetRadioStatus,
  PairedDevice,
} from '../types/launcher';

export interface NativeAndroidAppInfo {
  name: string;
  packageName: string;
}

export interface NativePhonePermissions {
  contacts: boolean;
  callLog: boolean;
  bluetooth: boolean;
  callPhone: boolean;
  phoneState: boolean;
  mediaListener: boolean;
  /** May draw over other apps, needed to show an incoming call on top of Waze */
  overlay: boolean;
}

export interface NativeWifiStatus {
  connected: boolean;
  level: number; // 0..4
  ssid: string;
}

export interface NativeCellularStatus {
  hasSim: boolean;
  level: number; // 0..4
  carrier: string;
  networkType: string; // '5G' | '4G' | '3G' | '2G' | ''
}

export interface NativeMediaQueueItem {
  queueId: string;
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
}

export interface NativeMediaSession {
  hasPermission: boolean;
  active: boolean;
  /** The app that plays now, also when the chosen source is another one */
  playingPackage: string;
  packageName: string;
  appName: string;
  title: string;
  artist: string;
  album: string;
  isPlaying: boolean;
  durationSec: number;
  positionSec: number;
  artworkDataUrl: string;
  queueTitle: string;
  activeQueueId: string;
  queue: NativeMediaQueueItem[];
}

export interface NativeBrightnessStatus {
  percent: number;
  canWriteSettings: boolean;
}

export interface NativeCanbusClimate {
  sourceAction: string;
  updatedAt: number;
  driverTempC?: number;
  passengerTempC?: number;
  outsideTempC?: number;
  fanSpeed?: number;
  ac?: boolean;
  power?: boolean;
  dual?: boolean;
  auto?: boolean;
  recirculation?: boolean;
  toWindshield?: boolean;
  toFace?: boolean;
  toFeet?: boolean;
}

export interface NativeDiagnosticsState {
  active: boolean;
  watchedActionCount: number;
  customActions: string[];
  /** The newest ones only, see getNativeDiagnosticLog */
  events: string[];
  eventCount: number;
}

export interface Sync3AndroidBridge {
  isAndroidLauncher?: () => boolean;
  launchPackage?: (packageName: string) => boolean;
  isWindowOpen?: (packageName: string) => boolean;
  hideOtherWindows?: (packageName: string) => void;
  closeWindow?: (packageName: string) => void;
  quitApp?: (packageName: string) => void;
  isAndroidBarOnTop?: () => boolean;
  getAndroidBarHeight?: () => number;
  openInWindow?: (
    packageName: string,
    uri: string,
    left: number,
    top: number,
    right: number,
    bottom: number
  ) => boolean;
  checkUncovered?: () => void;
  getWindowSupport?: () => string;
  openDeveloperOptions?: () => boolean;
  openUrl?: (url: string) => boolean;
  dialNumber?: (phone: string) => boolean;
  endActiveCall?: () => boolean;
  answerRingingCall?: () => boolean;
  rejectRingingCall?: () => boolean;
  playRadio?: (requestJson: string) => void;
  controlRadio?: (action: 'pause' | 'resume' | 'stop') => void;
  setRadioMuted?: (muted: boolean) => void;
  getRadioStateJson?: () => string;
  setRadioResumeEnabled?: (enabled: boolean) => void;
  shouldResumeRadio?: () => boolean;
  openOverlayPermission?: () => boolean;
  getShareReceiverJson?: () => string;
  setShareReceiver?: (enabled: boolean) => void;
  openShareWebPage?: () => string;
  setShareCode?: (ask: boolean) => void;
  allowSharePairing?: () => void;
  answerSharePairing?: (accept: boolean) => void;
  forgetSharePhones?: () => void;
  getAppIconsJson?: () => string;
  setAppIcon?: (id: string) => void;
  isDefaultLauncher?: () => boolean;
  requestDefaultLauncher?: () => void;
  installUpdate?: (url: string) => void;
  getErrorLog?: () => string;
  logError?: (message: string) => void;
  clearErrorLog?: () => void;
  shareText?: (name: string, text: string) => boolean;
  takeScreenshot?: (name: string) => void;
  getScreenshotCount?: () => number;
  shareScreenshots?: () => boolean;
  shareCarApp?: () => void;
  clearScreenshots?: () => void;
  openBluetoothSettings?: () => boolean;
  openNativePhoneApp?: () => boolean;
  openMediaAccessSettings?: () => boolean;
  requestPhonePermissions?: () => void;
  getPhonePermissionsJson?: () => string;
  isBluetoothOn?: () => boolean;
  getBluetoothDevicesJson?: () => string;
  getWifiStatusJson?: () => string;
  getCellularStatusJson?: () => string;
  getActiveMediaJson?: () => string;
  setMediaSourcePackages?: (packages: string) => void;
  sendMediaAction?: (action: 'toggle' | 'play' | 'pause' | 'next' | 'previous') => boolean;
  seekMediaTo?: (seconds: number) => boolean;
  skipToQueueItem?: (queueId: string) => boolean;
  getContactsJson?: () => string;
  getCallLogJson?: () => string;
  getInstalledAppsJson?: () => string;
  getAppIconDataUrl?: (packageName: string) => string;
  getSystemVolumeJson?: () => string;
  setSystemVolume?: (level: number) => void;
  setSystemVolumeQuietly?: (level: number) => void;
  speak?: (text: string, language: string) => void;
  stopSpeaking?: () => void;
  openVoiceSettings?: () => boolean;
  toggleSystemMute?: () => boolean;
  getSystemBrightnessJson?: () => string;
  openWriteSettingsPermission?: () => boolean;
  setScreenBrightness?: (percent: number) => void;
  setScreenBrightnessWithOverride?: (percent: number, overrideWindow: boolean) => void;
  clearWindowBrightnessOverride?: () => void;
  adjustSystemVolume?: (delta: number) => void;
  setVolumeUiMode?: (mode: 'internal' | 'system') => void;
  setVolumeOverApps?: (enabled: boolean) => void;
  setCarPopups?: (json: string) => void;
  setDoorQuiet?: (enabled: boolean, resumesMusic: boolean) => void;
  openAndroidSettings?: () => boolean;
  /** 1 on, 0 off, -1 not known */
  getHeadlights?: () => number;
  /** An empty text takes it away; the icon is a path in 24 x 24 */
  setCarWarning?: (text: string, icon: string) => void;
  playWarningChime?: () => void;
  showSystemVolumeBar?: () => void;
  requestRadioMetadataAsync?: (requestId: string, streamUrl: string, apiUrl: string) => void;
  getCanbusClimateJson?: () => string;
  getCarBatteryVolts?: () => number;
  /** Bits of the open doors, see OpenDoorsNotice */
  getCarDoors?: () => number;
  /** Said by the car itself, sooner than the GPS notices */
  isCarRolling?: () => boolean;
  getDiagnosticsStateJson?: () => string;
  setDiagnosticSnifferActive?: (active: boolean) => boolean;
  addDiagnosticAction?: (action: string) => boolean;
  clearDiagnosticLog?: () => boolean;
  startVehicleDiagnosticsScan?: () => void;
  getDiagnosticLog?: () => string;
  copyTextToClipboard?: (text: string) => boolean;
  setAutoSwitchCallToSpeaker?: (enabled: boolean) => void;
  setBackgroundGps?: (enabled: boolean) => void;
  setAndroidDarkMode?: (dark: boolean) => boolean;
  transferCallAudioToPhoneSpeaker?: () => boolean;
  setAutoStartConfig?: (json: string) => void;
  triggerAutoStartNow?: () => boolean;
  getNativeDspPackage?: () => string;
  openNativeDspEqualizer?: () => boolean;
}

declare global {
  interface Window {
    Sync3Android?: Sync3AndroidBridge;
  }
}

export function isRunningInAndroidApk(): boolean {
  try {
    return Boolean(window.Sync3Android?.isAndroidLauncher?.());
  } catch {
    return false;
  }
}

export interface NativeRadioState {
  status: InternetRadioStatus;
  stationId: string;
  streamUrl: string;
}

export interface NativeIncomingCall {
  phone: string;
  name: string;
}

export interface NativeUpdateState {
  state: 'downloading' | 'installing' | 'needs-permission' | 'not-newer' | 'error';
  percent: number;
}

/** False in the browser preview, where the page plays internet radio itself. */
export function hasNativeRadio(): boolean {
  return typeof window.Sync3Android?.playRadio === 'function';
}

/** Hands the whole station list over, so steering wheel keys can change stations on their own. */
export function playNativeRadio(
  stationId: string,
  stations: Array<{ station: InternetRadioStation; streamUrls: string[] }>,
  afterIgnition = false
): void {
  window.Sync3Android?.playRadio?.(
    JSON.stringify({
      stationId,
      afterIgnition,
      stations: stations.map(({ station, streamUrls }) => ({
        id: station.id,
        name: station.name,
        streams: streamUrls,
      })),
    })
  );
}

export function controlNativeRadio(action: 'pause' | 'resume' | 'stop'): void {
  window.Sync3Android?.controlRadio?.(action);
}

export function getNativeRadioState(): NativeRadioState | null {
  try {
    const raw = window.Sync3Android?.getRadioStateJson?.();
    return raw ? (JSON.parse(raw) as NativeRadioState) : null;
  } catch {
    return null;
  }
}

/** True when the radio was playing as the car was switched off, and has not been resumed yet. */
export function shouldResumeNativeRadio(): boolean {
  return Boolean(window.Sync3Android?.shouldResumeRadio?.());
}

export function setNativeRadioResumeEnabled(enabled: boolean): void {
  window.Sync3Android?.setRadioResumeEnabled?.(enabled);
}

export interface ShareReceiverState {
  state: 'off' | 'ready' | 'needs-permission' | 'needs-location' | 'no-google' | 'error';
  /** How many phones may send links */
  phones: number;
  /** Whether the driver confirms a new phone by comparing a code */
  askForCode: boolean;
  /** A new phone may connect now */
  waitsForPhone: boolean;
}

/** Null outside the Android app. */
export function getShareReceiver(): ShareReceiverState | null {
  const json = window.Sync3Android?.getShareReceiverJson?.();
  return json ? (JSON.parse(json) as ShareReceiverState) : null;
}

export function setShareReceiver(enabled: boolean): void {
  window.Sync3Android?.setShareReceiver?.(enabled);
}

/** Address of the radio's page for phones without this app; empty without a local network. */
export function openShareWebPage(): string {
  return window.Sync3Android?.openShareWebPage?.() ?? '';
}

export function setShareCode(ask: boolean): void {
  window.Sync3Android?.setShareCode?.(ask);
}

export function allowSharePairing(): void {
  window.Sync3Android?.allowSharePairing?.();
}

export function answerSharePairing(accept: boolean): void {
  window.Sync3Android?.answerSharePairing?.(accept);
}

export function forgetSharePhones(): void {
  window.Sync3Android?.forgetSharePhones?.();
}

/** Opens a link in the app that belongs to it; false when there is none. */
export function openLink(url: string): boolean {
  return Boolean(window.Sync3Android?.openUrl?.(url));
}

export interface AppIconChoice {
  id: 'sync' | 'ford';
  selected: boolean;
  /** Data URL */
  image: string;
}

/** Icons for the list of apps; empty outside the Android app. */
export function getAppIcons(): AppIconChoice[] {
  try {
    return JSON.parse(window.Sync3Android?.getAppIconsJson?.() ?? '[]') as AppIconChoice[];
  } catch {
    return [];
  }
}

export function setAppIcon(id: AppIconChoice['id']): void {
  window.Sync3Android?.setAppIcon?.(id);
}

/** Null outside the Android app, where there is no Home key to take over. */
export function isDefaultLauncher(): boolean | null {
  return window.Sync3Android?.isDefaultLauncher?.() ?? null;
}

export function requestDefaultLauncher(): void {
  window.Sync3Android?.requestDefaultLauncher?.();
}

export function openNativeOverlayPermission(): boolean {
  return Boolean(window.Sync3Android?.openOverlayPermission?.());
}

export function answerNativeCall(): boolean {
  try {
    return Boolean(window.Sync3Android?.answerRingingCall?.());
  } catch {
    return false;
  }
}

export function rejectNativeCall(): boolean {
  try {
    return Boolean(window.Sync3Android?.rejectRingingCall?.());
  } catch {
    return false;
  }
}

export function launchNativeAndroidPackage(packageName: string): boolean {
  try {
    return Boolean(window.Sync3Android?.launchPackage?.(packageName));
  } catch {
    return false;
  }
}

export function canOpenAppsInWindow(): boolean {
  return typeof window.Sync3Android?.openInWindow === 'function';
}

/** Android may show its bars together with a window, which makes the launcher's page smaller. */
const BARS_MS = 4000;
const BARS_SETTLE_MS = 300;
const stopFollowing = new Map<string, () => void>();

/** Places the window again when the page changes its size right after the window was opened. */
function followTarget(packageName: string, target: Element): void {
  stopFollowing.get(packageName)?.();
  let settled: ReturnType<typeof setTimeout> | undefined;
  const onResize = () => {
    clearTimeout(settled);
    settled = setTimeout(() => {
      if (target.isConnected) placeWindow(packageName, target, '');
    }, BARS_SETTLE_MS);
  };
  const onVisible = (event: Event) => {
    if (!(event as CustomEvent<{ visible?: boolean }>).detail?.visible) stop();
  };
  const stop = () => {
    clearTimeout(settled);
    clearTimeout(end);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('sync3-android-visible', onVisible);
    stopFollowing.delete(packageName);
  };
  const end = setTimeout(stop, BARS_MS);
  window.addEventListener('resize', onResize);
  window.addEventListener('sync3-android-visible', onVisible);
  stopFollowing.set(packageName, stop);
}

function placeWindow(packageName: string, target: Element, uri: string): boolean {
  const { left, top, right, bottom } = target.getBoundingClientRect();
  const { innerWidth: w, innerHeight: h } = window;
  try {
    return Boolean(
      window.Sync3Android?.openInWindow?.(packageName, uri, left / w, top / h, right / w, bottom / h)
    );
  } catch {
    return false;
  }
}

/** Opens an installed app in a floating window placed over the given element. */
export function openAppInWindow(packageName: string, target: Element, uri = ''): boolean {
  const opening = placeWindow(packageName, target, uri);
  if (opening) followTarget(packageName, target);
  return opening;
}

/** True while the app is in one of the launcher's windows, also one hidden behind the launcher. */
export function isAppWindowOpen(packageName: string): boolean {
  try {
    return Boolean(window.Sync3Android?.isWindowOpen?.(packageName));
  } catch {
    return false;
  }
}

/**
 * Closes the app's window; one that belongs to the app itself only goes behind the launcher.
 * A navigation is ended as well, if possible. Other apps may go on, so that music keeps playing.
 */
export function closeAppWindow(packageName: string): void {
  stopFollowing.get(packageName)?.();
  try {
    if (isNavigationApp(packageName) && window.Sync3Android?.quitApp) window.Sync3Android.quitApp(packageName);
    else window.Sync3Android?.closeWindow?.(packageName);
  } catch {
    // The driver can still close it by its own X
  }
}

/** Puts all windows but this one behind the launcher; they stay open. */
export function hideOtherWindows(packageName: string): void {
  try {
    window.Sync3Android?.hideOtherWindows?.(packageName);
  } catch {
    // The driver can still close them
  }
}

export function isAndroidBarOnTop(): boolean {
  try {
    return Boolean(window.Sync3Android?.isAndroidBarOnTop?.());
  } catch {
    return false;
  }
}

/** The height of Android's own bar in CSS pixels, also while it is hidden; 0 outside the app */
export function androidBarHeight(): number {
  try {
    return Math.ceil((window.Sync3Android?.getAndroidBarHeight?.() ?? 0) / window.devicePixelRatio);
  } catch {
    return 0;
  }
}

/** Asks Android to report again when no other app's window covers the launcher (Android 15+). */
export function checkLauncherUncovered(): void {
  try {
    window.Sync3Android?.checkUncovered?.();
  } catch {
    // The next touch tells it as well
  }
}

export function getAppWindowSupport(): string {
  try {
    return window.Sync3Android?.getWindowSupport?.() ?? '';
  } catch {
    return '';
  }
}

export function openNativeDeveloperOptions(): void {
  try {
    window.Sync3Android?.openDeveloperOptions?.();
  } catch {
    // The settings page is missing on some head units
  }
}

export function dialViaNativeAndroid(phone: string): boolean {
  try {
    return Boolean(window.Sync3Android?.dialNumber?.(phone));
  } catch {
    return false;
  }
}

export function openNativeBluetoothSettings(): boolean {
  try {
    return Boolean(window.Sync3Android?.openBluetoothSettings?.());
  } catch {
    return false;
  }
}

export function openNativePhoneApp(): boolean {
  try {
    return Boolean(window.Sync3Android?.openNativePhoneApp?.());
  } catch {
    return false;
  }
}

export function openNativeMediaAccessSettings(): boolean {
  try {
    return Boolean(window.Sync3Android?.openMediaAccessSettings?.());
  } catch {
    return false;
  }
}

export function requestNativePhonePermissions(): void {
  try {
    window.Sync3Android?.requestPhonePermissions?.();
  } catch {
    // Ignore outside Android APK
  }
}

export function getNativePhonePermissions(): NativePhonePermissions {
  try {
    const raw = window.Sync3Android?.getPhonePermissionsJson?.();
    if (!raw) {
      return {
        contacts: false,
        callLog: false,
        bluetooth: false,
        callPhone: false,
        phoneState: false,
        mediaListener: false,
      overlay: false,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      contacts: Boolean(parsed?.contacts),
      callLog: Boolean(parsed?.callLog),
      bluetooth: Boolean(parsed?.bluetooth),
      callPhone: Boolean(parsed?.callPhone),
      phoneState: Boolean(parsed?.phoneState),
      mediaListener: Boolean(parsed?.mediaListener),
      overlay: Boolean(parsed?.overlay),
    };
  } catch {
    return {
      contacts: false,
      callLog: false,
      bluetooth: false,
      callPhone: false,
      phoneState: false,
      mediaListener: false,
      overlay: false,
    };
  }
}

/** Without the permission nothing is known about the phone, so Bluetooth counts as off */
export function isNativeBluetoothOn(): boolean {
  return getNativePhonePermissions().bluetooth && (window.Sync3Android?.isBluetoothOn?.() ?? true);
}

export function getNativeBluetoothDevices(): PairedDevice[] {
  try {
    const raw = window.Sync3Android?.getBluetoothDevicesJson?.();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((d) => typeof d?.name === 'string' && typeof d?.id === 'string')
      .map((d) => ({
        id: String(d.id),
        name: shortDeviceName(String(d.name)),
        battery: typeof d.battery === 'number' ? d.battery : -1,
        batteryIsCoarse: Boolean(d.batteryIsCoarse),
        signal: typeof d.signal === 'number' ? d.signal : -1,
        connected: Boolean(d.connected),
        audioProfile: Boolean(d.audioProfile ?? true),
        phoneProfile: Boolean(d.phoneProfile ?? true),
      }));
  } catch {
    return [];
  }
}

export function getNativeWifiStatus(): NativeWifiStatus | null {
  try {
    const raw = window.Sync3Android?.getWifiStatusJson?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      connected: Boolean(parsed?.connected),
      level:
        typeof parsed?.level === 'number' ? Math.max(0, Math.min(4, Math.round(parsed.level))) : 0,
      ssid: typeof parsed?.ssid === 'string' ? parsed.ssid : '',
    };
  } catch {
    return null;
  }
}

export function getNativeCellularStatus(): NativeCellularStatus | null {
  try {
    const raw = window.Sync3Android?.getCellularStatusJson?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return {
      hasSim: Boolean(parsed?.hasSim),
      level:
        typeof parsed?.level === 'number' ? Math.max(0, Math.min(4, Math.round(parsed.level))) : 0,
      carrier: typeof parsed?.carrier === 'string' ? parsed.carrier : '',
      networkType: typeof parsed?.networkType === 'string' ? parsed.networkType : '',
    };
  } catch {
    return null;
  }
}

export function getNativeMediaSession(): NativeMediaSession | null {
  try {
    const raw = window.Sync3Android?.getActiveMediaJson?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const rawQueue = Array.isArray(parsed?.queue) ? parsed.queue : [];
    const queue: NativeMediaQueueItem[] = rawQueue
      .filter((item: unknown) => item && typeof (item as { title?: unknown }).title === 'string')
      .map((item: Record<string, unknown>) => ({
        queueId: String(item.queueId ?? ''),
        title: String(item.title ?? ''),
        artist: typeof item.artist === 'string' ? item.artist : '',
        album: typeof item.album === 'string' ? item.album : '',
        artworkUrl: typeof item.artworkUrl === 'string' ? item.artworkUrl : '',
      }));

    return {
      hasPermission: Boolean(parsed?.hasPermission),
      active: Boolean(parsed?.active),
      playingPackage: typeof parsed?.playingPackage === 'string' ? parsed.playingPackage : '',
      packageName: typeof parsed?.packageName === 'string' ? parsed.packageName : '',
      appName: typeof parsed?.appName === 'string' ? parsed.appName : '',
      title: typeof parsed?.title === 'string' ? parsed.title : '',
      artist: typeof parsed?.artist === 'string' ? parsed.artist : '',
      album: typeof parsed?.album === 'string' ? parsed.album : '',
      isPlaying: Boolean(parsed?.isPlaying),
      durationSec: typeof parsed?.durationSec === 'number' ? Math.max(0, parsed.durationSec) : 0,
      positionSec: typeof parsed?.positionSec === 'number' ? Math.max(0, parsed.positionSec) : 0,
      artworkDataUrl: typeof parsed?.artworkDataUrl === 'string' ? parsed.artworkDataUrl : '',
      queueTitle: typeof parsed?.queueTitle === 'string' ? parsed.queueTitle : '',
      activeQueueId: typeof parsed?.activeQueueId === 'string' ? parsed.activeQueueId : '',
      queue,
    };
  } catch {
    return null;
  }
}

/** Limits the media session to these apps; an empty list means whichever app plays now. */
export function setNativeMediaPackages(packages: string[]): void {
  window.Sync3Android?.setMediaSourcePackages?.(packages.join(','));
}

export function sendNativeMediaAction(
  action: 'toggle' | 'play' | 'pause' | 'next' | 'previous'
): boolean {
  try {
    return Boolean(window.Sync3Android?.sendMediaAction?.(action));
  } catch {
    return false;
  }
}

export function seekNativeMediaTo(seconds: number): boolean {
  try {
    return Boolean(window.Sync3Android?.seekMediaTo?.(Math.max(0, Math.round(seconds))));
  } catch {
    return false;
  }
}

export function skipNativeMediaQueueItem(queueId: string): boolean {
  try {
    if (!queueId) return false;
    return Boolean(window.Sync3Android?.skipToQueueItem?.(queueId));
  } catch {
    return false;
  }
}

export function getNativeContacts(): Contact[] {
  try {
    const raw = window.Sync3Android?.getContactsJson?.();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c) => typeof c?.phone === 'string' && c.phone.trim().length > 0)
      .map((c) => ({
        id: String(c.id ?? c.phone),
        name: String(c.name ?? c.phone),
        phone: String(c.phone),
        label: String(c.label ?? 'Mobile'),
        favorite: Boolean(c.favorite),
      }));
  } catch {
    return [];
  }
}

export function getNativeCallLog(): CallRecord[] {
  try {
    const raw = window.Sync3Android?.getCallLogJson?.();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r) => typeof r?.phone === 'string' && r.phone.trim().length > 0)
      .map((r) => ({
        id: String(r.id ?? `${r.phone}-${r.timeLabel}`),
        name: String(r.name ?? r.phone),
        phone: String(r.phone),
        type:
          r.type === 'incoming' || r.type === 'outgoing' || r.type === 'missed'
            ? r.type
            : 'outgoing',
        timeLabel: String(r.timeLabel ?? ''),
      }));
  } catch {
    return [];
  }
}

export function getNativeSystemBrightness(): NativeBrightnessStatus | null {
  try {
    const raw = window.Sync3Android?.getSystemBrightnessJson?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.percent !== 'number') return null;
    return {
      percent: Math.max(0, Math.min(100, Math.round(parsed.percent))),
      canWriteSettings: Boolean(parsed?.canWriteSettings),
    };
  } catch {
    return null;
  }
}

export function openNativeWriteSettingsPermission(): boolean {
  try {
    return Boolean(window.Sync3Android?.openWriteSettingsPermission?.());
  } catch {
    return false;
  }
}

export function setNativeAndroidBrightness(percent: number, overrideWindow = true): void {
  try {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    if (window.Sync3Android?.setScreenBrightnessWithOverride) {
      window.Sync3Android.setScreenBrightnessWithOverride(clamped, overrideWindow);
    } else if (overrideWindow) {
      window.Sync3Android?.setScreenBrightness?.(clamped);
    }
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function clearNativeAndroidBrightnessOverride(): void {
  try {
    window.Sync3Android?.clearWindowBrightnessOverride?.();
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function adjustNativeAndroidVolume(delta: number): void {
  try {
    window.Sync3Android?.adjustSystemVolume?.(delta);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function getNativeAppIcon(packageName: string): string {
  try {
    return window.Sync3Android?.getAppIconDataUrl?.(packageName) ?? '';
  } catch {
    return '';
  }
}

/** The level is on the head unit's own scale, which ends at max. */
export function getNativeSystemVolume(): { level: number; max: number; muted: boolean } | null {
  try {
    const raw = window.Sync3Android?.getSystemVolumeJson?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.level !== 'number') return null;
    const max = parsed.max > 0 ? parsed.max : DEFAULT_VOLUME_MAX;
    return {
      level: Math.max(0, Math.min(max, Math.round(parsed.level))),
      max,
      muted: Boolean(parsed?.muted),
    };
  } catch {
    return null;
  }
}

export function setNativeAndroidVolume(level: number): void {
  try {
    window.Sync3Android?.setSystemVolume?.(level);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

/** For changes the driver did not ask for: no volume bar on the screen. */
export function setNativeVolumeQuietly(level: number): void {
  try {
    window.Sync3Android?.setSystemVolumeQuietly?.(level);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

const VOICE_TAGS = { pl: 'pl-PL', en: 'en-US' } as const;

/** The head unit answers with a `sync3-android-voice` event: ready, no-language or no-engine. */
export function speak(text: string, lang: keyof typeof VOICE_TAGS): void {
  try {
    if (window.Sync3Android?.speak) {
      window.Sync3Android.speak(text, VOICE_TAGS[lang]);
    } else if (!isRunningInAndroidApk() && 'speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = VOICE_TAGS[lang];
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // Directions stay visible on the screen
  }
}

export function stopSpeaking(): void {
  try {
    window.Sync3Android?.stopSpeaking?.();
    window.speechSynthesis?.cancel();
  } catch {
    // Nothing was being said
  }
}

export function openVoiceSettings(): boolean {
  try {
    return Boolean(window.Sync3Android?.openVoiceSettings?.());
  } catch {
    return false;
  }
}

export function toggleNativeAndroidMute(): boolean | null {
  try {
    if (!window.Sync3Android?.toggleSystemMute) return null;
    return Boolean(window.Sync3Android.toggleSystemMute());
  } catch {
    return null;
  }
}

export function setNativeAndroidVolumeUiMode(mode: 'internal' | 'system', overApps: boolean): void {
  try {
    window.Sync3Android?.setVolumeUiMode?.(mode);
    window.Sync3Android?.setVolumeOverApps?.(overApps);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

/** Whether an open door pauses and mutes the music; Android does it, also behind other apps */
export function setNativeDoorQuiet(enabled: boolean, resumesMusic: boolean): void {
  try {
    window.Sync3Android?.setDoorQuiet?.(enabled, resumesMusic);
  } catch {
    // Ignore when not running inside Android WebView
  }
}

/** Which data of the car appear on top of other apps, with the texts in the launcher's language */
export function setNativeCarPopups(popups: {
  climate: boolean;
  doors: boolean;
  overApps: boolean;
  metric: boolean;
  lang: string;
  texts: Record<string, string>;
}): void {
  try {
    window.Sync3Android?.setCarPopups?.(JSON.stringify(popups));
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function showNativeAndroidVolumeBar(): void {
  try {
    window.Sync3Android?.showSystemVolumeBar?.();
  } catch {
    // Ignore when not running inside Android WebView
  }
}

export function getInstalledNativeAndroidApps(): NativeAndroidAppInfo[] {
  try {
    const raw = window.Sync3Android?.getInstalledAppsJson?.();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NativeAndroidAppInfo =>
        typeof item?.name === 'string' && typeof item?.packageName === 'string'
    );
  } catch {
    return [];
  }
}

export interface NativeRadioMetadataResult {
  apiBody?: string;
  icyTitle?: string;
}

let radioMetaReqSeq = 0;

export function fetchNativeRadioMetadata(
  streamUrl: string,
  apiUrl: string
): Promise<NativeRadioMetadataResult | null> {
  return new Promise((resolve) => {
    try {
      const bridge = window.Sync3Android;
      if (!bridge?.requestRadioMetadataAsync) {
        resolve(null);
        return;
      }
      const reqId = `rm_${Date.now()}_${++radioMetaReqSeq}`;
      let settled = false;

      const onEvent = (evt: Event) => {
        const detail = (evt as CustomEvent<{ requestId?: string; apiBody?: string; icyTitle?: string }>)
          .detail;
        if (!detail || detail.requestId !== reqId) return;
        settled = true;
        window.clearTimeout(timer);
        window.removeEventListener('sync3-radio-meta', onEvent);
        resolve({
          apiBody: typeof detail.apiBody === 'string' ? detail.apiBody : undefined,
          icyTitle: typeof detail.icyTitle === 'string' ? detail.icyTitle : undefined,
        });
      };

      const timer = window.setTimeout(() => {
        if (settled) return;
        settled = true;
        window.removeEventListener('sync3-radio-meta', onEvent);
        resolve(null);
      }, 5500);

      window.addEventListener('sync3-radio-meta', onEvent);
      // Android refuses bridge functions that are called detached from their object
      bridge.requestRadioMetadataAsync(reqId, streamUrl, apiUrl);
    } catch {
      resolve(null);
    }
  });
}

export function getNativeCanbusClimate(): NativeCanbusClimate | null {
  try {
    const raw = window.Sync3Android?.getCanbusClimateJson?.();
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      sourceAction: typeof parsed.sourceAction === 'string' ? parsed.sourceAction : '',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      driverTempC: typeof parsed.driverTempC === 'number' ? parsed.driverTempC : undefined,
      passengerTempC: typeof parsed.passengerTempC === 'number' ? parsed.passengerTempC : undefined,
      outsideTempC: typeof parsed.outsideTempC === 'number' ? parsed.outsideTempC : undefined,
      fanSpeed: typeof parsed.fanSpeed === 'number' ? parsed.fanSpeed : undefined,
      ac: typeof parsed.ac === 'boolean' ? parsed.ac : undefined,
      power: typeof parsed.power === 'boolean' ? parsed.power : undefined,
      dual: typeof parsed.dual === 'boolean' ? parsed.dual : undefined,
      auto: typeof parsed.auto === 'boolean' ? parsed.auto : undefined,
      recirculation: typeof parsed.recirculation === 'boolean' ? parsed.recirculation : undefined,
      toWindshield: typeof parsed.toWindshield === 'boolean' ? parsed.toWindshield : undefined,
      toFace: typeof parsed.toFace === 'boolean' ? parsed.toFace : undefined,
      toFeet: typeof parsed.toFeet === 'boolean' ? parsed.toFeet : undefined,
    };
  } catch {
    return null;
  }
}

export function getNativeDiagnosticsState(): NativeDiagnosticsState {
  try {
    const raw = window.Sync3Android?.getDiagnosticsStateJson?.();
    if (!raw) {
      return { active: false, watchedActionCount: 0, customActions: [], events: [], eventCount: 0 };
    }
    const parsed = JSON.parse(raw);
    return {
      active: Boolean(parsed?.active),
      watchedActionCount:
        typeof parsed?.watchedActionCount === 'number' ? parsed.watchedActionCount : 0,
      customActions: Array.isArray(parsed?.customActions)
        ? parsed.customActions.map((x: unknown) => String(x))
        : [],
      events: Array.isArray(parsed?.events)
        ? parsed.events.map((x: unknown) => String(x))
        : [],
      eventCount: Number(parsed?.eventCount) || 0,
    };
  } catch {
    return { active: false, watchedActionCount: 0, customActions: [], events: [], eventCount: 0 };
  }
}

export function setNativeDiagnosticSnifferActive(active: boolean): boolean {
  try {
    return Boolean(window.Sync3Android?.setDiagnosticSnifferActive?.(active));
  } catch {
    return false;
  }
}

export function addNativeDiagnosticAction(action: string): boolean {
  try {
    return Boolean(window.Sync3Android?.addDiagnosticAction?.(action));
  } catch {
    return false;
  }
}

export function clearNativeDiagnosticLog(): boolean {
  try {
    return Boolean(window.Sync3Android?.clearDiagnosticLog?.());
  } catch {
    return false;
  }
}

/** All events, not only the newest ones shown on the screen */
export function getNativeDiagnosticLog(): string {
  try {
    return window.Sync3Android?.getDiagnosticLog?.() ?? '';
  } catch {
    return '';
  }
}

let runningScan: Promise<string> | null = null;

/** Takes a few seconds the first time. Calls made meanwhile get the same result. */
export function scanNativeVehicleDiagnostics(): Promise<string> {
  runningScan ??= new Promise<string>((resolve) => {
    const finish = (report: string) => {
      window.removeEventListener('sync3-android-diag-scan', onResult);
      window.clearTimeout(timeoutId);
      runningScan = null;
      resolve(report);
    };
    const onResult = (e: Event) => finish((e as CustomEvent<string>).detail);
    const timeoutId = window.setTimeout(() => finish(''), 60_000);
    window.addEventListener('sync3-android-diag-scan', onResult);
    try {
      window.Sync3Android?.startVehicleDiagnosticsScan?.();
    } catch {
      finish('');
    }
  });
  return runningScan;
}

/** Opens the Android share menu with the text as a file. */
export async function shareReport(name: string, text: string): Promise<void> {
  if (!text) return;
  try {
    if (window.Sync3Android?.shareText) window.Sync3Android.shareText(name, text);
    else await navigator.share?.({ text });
  } catch {
    // The user closed the share menu
  }
}

/** Number of kept screenshots, -1 when they cannot be taken here. */
export function getNativeScreenshotCount(): number {
  try {
    return window.Sync3Android?.getScreenshotCount?.() ?? -1;
  } catch {
    return -1;
  }
}

/** Resolves to whether the picture of the launcher was saved. */
export function takeNativeScreenshot(name: string): Promise<boolean> {
  return new Promise((resolve) => {
    const finish = (saved: boolean) => {
      window.removeEventListener('sync3-android-screenshot', onResult);
      window.clearTimeout(timeoutId);
      resolve(saved);
    };
    const onResult = (e: Event) => finish((e as CustomEvent<boolean>).detail === true);
    const timeoutId = window.setTimeout(() => finish(false), 5000);
    window.addEventListener('sync3-android-screenshot', onResult);
    try {
      window.Sync3Android?.takeScreenshot?.(name);
    } catch {
      finish(false);
    }
  });
}

export async function copyNativeClipboardText(text: string): Promise<boolean> {
  try {
    if (window.Sync3Android?.copyTextToClipboard) {
      return Boolean(window.Sync3Android.copyTextToClipboard(text));
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function setNativeAutoSwitchCallToSpeaker(enabled: boolean): void {
  try {
    window.Sync3Android?.setAutoSwitchCallToSpeaker?.(enabled);
  } catch {
    // Ignore outside Android APK
  }
}

/** Dark or light for the other apps too. Returns false when Android does not allow it. */
export function setNativeDarkMode(dark: boolean): boolean {
  try {
    return window.Sync3Android?.setAndroidDarkMode?.(dark) ?? false;
  } catch {
    return false;
  }
}

/** Positions keep coming as `sync3-android-gps` while another app covers the launcher. */
export function setNativeBackgroundGps(enabled: boolean): void {
  try {
    window.Sync3Android?.setBackgroundGps?.(enabled);
  } catch {
    // Ignore outside Android APK
  }
}

/** Returns false when the head unit did not let the launcher hang up. */
export function endNativeCall(): boolean {
  try {
    return Boolean(window.Sync3Android?.endActiveCall?.());
  } catch {
    return false;
  }
}

export function transferNativeCallAudioToSpeaker(): boolean {
  try {
    return Boolean(window.Sync3Android?.transferCallAudioToPhoneSpeaker?.());
  } catch {
    return false;
  }
}

export interface NativeAutoStartConfig {
  enabled: boolean;
  packages: string[];
  returnToLauncher: boolean;
  returnDelaySec: number;
  resumeMedia: boolean;
}

export function setNativeAutoStartConfig(cfg: NativeAutoStartConfig): void {
  try {
    window.Sync3Android?.setAutoStartConfig?.(JSON.stringify(cfg));
  } catch {
    // Ignore outside Android APK
  }
}

export function triggerNativeAutoStartNow(): boolean {
  try {
    return Boolean(window.Sync3Android?.triggerAutoStartNow?.());
  } catch {
    return false;
  }
}

export function getNativeDspPackage(): string {
  try {
    return window.Sync3Android?.getNativeDspPackage?.() ?? '';
  } catch {
    return '';
  }
}

export function openNativeDspEqualizer(): boolean {
  try {
    return Boolean(window.Sync3Android?.openNativeDspEqualizer?.());
  } catch {
    return false;
  }
}
