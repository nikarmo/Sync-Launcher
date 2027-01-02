import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  AudioLines,
  Bluetooth,
  Briefcase,
  Check,
  Clock,
  CirclePlay,
  Disc3,
  ExternalLink,
  Globe,
  Home,
  Moon,
  Music2,
  Play,
  Power,
  Radio,
  RotateCcw,
  Search,
  Sliders,
  Sun,
  Usb,
  Youtube,
  Volume2,
  Wifi,
} from 'lucide-react';
import { phoneBatteryText } from '../lib/phoneBattery';
import { carArrowSvg } from '../lib/carArrow';
import { useUpdateCheckOnOpen } from '../context/AppUpdateContext';
import { useLauncher } from '../context/LauncherContext';
import { GOOGLE_MAPS_API_KEY } from '../lib/mapsKey';
import {
  AppLanguage,
  AudioSource,
  BootLogo,
  BrightnessMode,
  IconStyle,
  MapProvider,
  SkinVariant,
  SignAtNight,
  SpeedLimitMode,
  DockTabId,
  ThemeMode,
  UiScaleOption,
  BarHeight,
} from '../types/launcher';
import {
  SettingsTileIconId,
  SyncMy20SettingsTileIcon,
  SyncTabIcon,
  ProjectionSourceIcon,
  tabIcon,
} from '../components/SyncIcons';
import { RecentPlacesCard } from '../components/RecentPlaces';
import { OnOffSwitch } from '../components/OnOffSwitch';
import { ShareReceiverCard } from '../components/ShareReceiverCard';
import { AppIconCard } from '../components/AppIconCard';
import { CarBatteryRow } from '../components/CarBatteryRow';
import { FontChoice } from '../components/FontChoice';
import { SpeedLimitSign } from '../components/SpeedLimitSign';
import { DefaultLauncherCard } from '../components/DefaultLauncherCard';
import { UpdateCard } from '../components/UpdateBanner';
import { soundLevelOf } from '../components/SoundWaves';
import { DiagnosticsPanel } from '../components/DiagnosticsPanel';
import { canOpenAppsInWindow, getNativeDiagnosticsState, setNativeDarkMode } from '../utils/androidBridge';

const SIGNS_AT_NIGHT: SignAtNight[] = ['white', 'dimmed', 'grey', 'dark'];

type SettingsSection =
  | null
  | 'display'
  | 'appearance'
  | 'clock'
  | 'audio'
  | 'connectivity'
  | 'vehicle'
  | 'diagnostics';

export const SettingsScreen: React.FC = () => {
  const {
    settings,
    effectiveUiScalePercent,
    effectiveBrightness,
    systemBrightness,
    openAndroidWriteSettings,
    isDark,
    updateSettings,
    canStartTunnelDemo,
    startTunnelDemo,
    toggleDockTabVisible,
    resetAllDefaults,
    setCalmScreen,
    setActiveTab,
    devices,
    connectDevice,
    transferCallToPhoneSpeaker,
    sound,
    updateSound,
    toggleAudioSourceEnabled,
    availableAudioSources,
    availableDockTabs,
    openOverlayPermission,
    nativeDspPackage,
    openNativeDspEq,
    runAutoStartNow,
    toggleAutoStartPackage,
    apps,
    installedNativeApps,
    getAppIconUrl,
    isAndroidApk,
    phonePermissions,
    cellularStatus,
    openAndroidMediaAccessSettings,
    requestAndroidPhonePermissions,
    weather,
    saveQuickPlace,
    lang,
    t,
    volume,
    volumeMax,
    muted,
  } = useLauncher();

  const climateTabVisible =
    availableDockTabs.includes('climate') && settings.visibleDockTabs.climate !== false;

  const formatTwilightTime = (iso: string | null | undefined): string => {
    if (!iso) return '--:--';
    const match = iso.match(/T(\d{2}):(\d{2})/);
    if (!match) return '--:--';
    const hr = Number(match[1]);
    const min = match[2];
    if (settings.clock24h) return `${String(hr).padStart(2, '0')}:${min}`;
    const h12 = hr % 12 || 12;
    return `${h12}:${min} ${hr >= 12 ? 'PM' : 'AM'}`;
  };

  const [section, setSection] = useState<SettingsSection>(null);
  useUpdateCheckOnOpen();
  const [darkAndroidRefused, setDarkAndroidRefused] = useState(false);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [scaleDraft, setScaleDraft] = useState<string | null>(null);
  const [dspFeedback, setDspFeedback] = useState<string | null>(null);
  const [autoStartTestToast, setAutoStartTestToast] = useState<boolean>(false);
  const [autoStartShowAll, setAutoStartShowAll] = useState<boolean>(false);
  const [autoStartQuery, setAutoStartQuery] = useState<string>('');
  const [diagLiveMeta, setDiagLiveMeta] = useState<{ active: boolean; count: number }>({
    active: false,
    count: 0,
  });

  const autoStartCandidates = useMemo(() => {
    const popularOrder = [
      'pl.neptis.yanosik.mobi.android',
      'com.spotify.music',
      'com.waze',
      'com.google.android.apps.maps',
      'com.google.android.apps.youtube.music',
      'org.prowl.torque',
      'com.maxmpz.audioplayer',
      'com.netflix.mediaclient',
      'com.google.android.youtube',
    ];
    const previewFallbacks: Array<{ name: string; packageName: string }> = [
      { name: 'Yanosik', packageName: 'pl.neptis.yanosik.mobi.android' },
      { name: 'Spotify', packageName: 'com.spotify.music' },
      { name: 'Waze', packageName: 'com.waze' },
      { name: 'Google Maps', packageName: 'com.google.android.apps.maps' },
      { name: 'YouTube Music', packageName: 'com.google.android.apps.youtube.music' },
      { name: 'Torque OBD2', packageName: 'org.prowl.torque' },
    ];

    const byPkg = new Map<string, { name: string; packageName: string }>();
    const addEntry = (name: string, packageName: string) => {
      const pkg = packageName.trim();
      if (!pkg || pkg === 'com.sync3.launcher' || pkg.startsWith('com.headunit.')) return;
      if (!byPkg.has(pkg)) {
        byPkg.set(pkg, { name: name.trim() || pkg, packageName: pkg });
      }
    };

    if (installedNativeApps.length > 0) {
      for (const a of installedNativeApps) {
        addEntry(a.name, a.packageName);
      }
    } else {
      for (const a of previewFallbacks) {
        addEntry(a.name, a.packageName);
      }
      for (const a of apps) {
        addEntry(a.name, a.packageName);
      }
    }

    // Ensure already-selected packages remain visible even if list refreshes
    for (const pkg of settings.autoStartPackages) {
      if (!byPkg.has(pkg)) {
        const shortName = pkg.split('.').pop() || pkg;
        addEntry(shortName, pkg);
      }
    }

    const selectedSet = new Set(settings.autoStartPackages);
    const rank = (pkg: string) => {
      if (selectedSet.has(pkg)) return -100 + settings.autoStartPackages.indexOf(pkg);
      const popIdx = popularOrder.indexOf(pkg);
      if (popIdx !== -1) return popIdx;
      return 1000;
    };

    return Array.from(byPkg.values()).sort((a, b) => {
      const ra = rank(a.packageName);
      const rb = rank(b.packageName);
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });
  }, [installedNativeApps, apps, settings.autoStartPackages]);

  useEffect(() => {
    if (!isAndroidApk || section !== null) return;
    const syncMeta = () => {
      const st = getNativeDiagnosticsState();
      setDiagLiveMeta({ active: st.active, count: st.eventCount });
    };
    syncMeta();
    window.addEventListener('sync3-android-diag-updated', syncMeta);
    return () => window.removeEventListener('sync3-android-diag-updated', syncMeta);
  }, [isAndroidApk, section]);

  const followsSun = settings.themeMode === 'sun';
  const isAtDayLevel = followsSun ? effectiveBrightness === settings.dayBrightness : !isDark;
  const isAtNightLevel = followsSun ? effectiveBrightness === settings.nightBrightness : isDark;

  const tiles: Array<{
    id: SettingsTileIconId;
    title: string;
    subtitle: string;
  }> = [
    {
      id: 'display',
      title: t.settings.tiles.display,
      subtitle: `${t.settings.themeModes[settings.themeMode]} · ${effectiveBrightness}%${!followsSun && settings.brightnessMode === 'auto' ? ' (Auto)' : ''}`,
    },
    {
      id: 'appearance',
      title: t.settings.tiles.appearance,
      subtitle: t.settings.skins[settings.skin].label,
    },
    {
      id: 'clock',
      title: t.settings.tiles.clock,
      subtitle: `${lang === 'pl' ? 'Polski' : 'English'} · ${settings.clock24h ? '24h' : '12h'} · ${settings.units === 'metric' ? 'km/h & °C' : 'mph & °F'}`,
    },
    {
      id: 'audio',
      title: t.settings.tiles.audio,
      subtitle: `${availableAudioSources.filter((src) => settings.enabledAudioSources[src] !== false).length}/${availableAudioSources.length} ${t.settings.audioSourcesShort} · ${t.settings.beepShort}: ${settings.touchBeep ? t.common.on : t.common.off}`,
    },
    {
      id: 'connectivity',
      title: t.settings.tiles.connectivity,
      subtitle: settings.wifiConnected ? settings.wifiSsid : t.settings.wifiOff,
    },
    {
      id: 'vehicle',
      title: t.settings.tiles.vehicle,
      subtitle: t.settings.vehicleSubtitle,
    },
    {
      id: 'diagnostics',
      title: t.settings.tiles.diagnostics,
      subtitle: diagLiveMeta.active
        ? `LIVE · ${diagLiveMeta.count}`
        : t.settings.diagTileSubtitle,
    },
    ...(isAndroidApk
      ? [
          {
            id: 'system' as const,
            title: t.settings.tiles.system,
            subtitle: t.settings.systemTileSubtitle,
          },
        ]
      : []),
  ];

  if (!section) {
    return (
      <div className="h-full p-1.5 overflow-y-auto">
        <div className="grid grid-cols-2 sm:grid-cols-3 sm:short:grid-cols-4 lg:grid-cols-4 auto-rows-fr gap-2.5 sm:gap-3 min-h-full">
          {tiles.map(({ id, title, subtitle }) => (
            <button
              key={id}
              type="button"
              onClick={() =>
                id === 'system' ? window.Sync3Android?.openAndroidSettings?.() : setSection(id)
              }
              className="sync-panel sync-press rounded-xl p-2 flex flex-col items-center justify-center gap-[min(0.75rem,1.6vh)] text-center min-h-[min(8rem,28vh)]"
            >
              <div
                className="flex items-center justify-center"
                style={{ color: isDark ? 'var(--sync-ink)' : 'var(--sync-accent)' }}
              >
                <SyncMy20SettingsTileIcon
                  id={id}
                  iconStyle={settings.iconStyle}
                  soundLevel={soundLevelOf(volume, volumeMax, muted)}
                  className="w-[min(3rem,8.5vh)] h-[min(3rem,8.5vh)]"
                />
              </div>
              {/* Room for three lines everywhere, so that the icons and the titles are level */}
              <div className="min-h-[3.75rem]">
                <div
                  className="font-display text-sm sm:text-base low:text-sm leading-tight font-bold"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  {title}
                </div>
                <div
                  className="text-xs font-medium mt-0.5"
                  style={{ color: 'var(--sync-ink-muted)' }}
                >
                  {subtitle}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full p-1.5 flex flex-col gap-1.5 overflow-hidden">
      <div className="flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSection(null);
            setConfirmReset(false);
          }}
          className="sync-pill sync-press flex items-center gap-2 px-4 min-h-[2.75rem] rounded-xl border text-sm font-semibold"
          style={{
            backgroundColor: 'var(--sync-surface)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.settings.title}</span>
        </button>
        <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-title, var(--sync-ink))' }}>
          {tiles.find((tile) => tile.id === section)?.title}
        </h2>
        <div className="w-24 hidden sm:block" />
      </div>

      <section className="sync-panel flex-1 rounded-xl p-4 sm:p-6 low:p-3 overflow-y-auto">
        {section === 'display' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.displayMode}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.displayModeDesc}
                </div>
                {weather?.sunriseIso && weather?.sunsetIso && (
                  <div
                    className="text-xs font-mono-tabular font-semibold mt-1"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    {t.settings.autoTwilightPrefix}: {t.common.sunrise}{' '}
                    {formatTwilightTime(weather.sunriseIso)} · {t.common.sunset}{' '}
                    {formatTwilightTime(weather.sunsetIso)}
                  </div>
                )}
              </div>
              <div className="sync-choice grid grid-cols-4 gap-1.5 shrink-0">
                {(['day', 'night', 'auto', 'sun'] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateSettings({ themeMode: mode })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold"
                    style={{
                      backgroundColor:
                        settings.themeMode === mode
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.themeMode === mode ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.themeMode === mode ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {t.settings.themeModes[mode]}
                  </button>
                ))}
              </div>
            </div>

            {(followsSun || settings.themeMode === 'auto') && (
              <div className="sync-switch-row flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.tunnelDim}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.tunnelDimDesc}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={startTunnelDemo}
                  disabled={!canStartTunnelDemo}
                  className="sync-press ml-auto mr-1.5 shrink-0 flex items-center gap-1.5 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Play className="w-3.5 h-3.5 shrink-0" />
                  {t.settings.tunnelDemo}
                </button>
                <OnOffSwitch
                  isOn={settings.tunnelDim}
                  onToggle={() => updateSettings({ tunnelDim: !settings.tunnelDim })}
                  label={t.settings.tunnelDim}
                />
              </div>
            )}

            {isAndroidApk && (
              <div className="sync-switch-row flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.darkAndroid}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {darkAndroidRefused ? t.settings.darkAndroidRefused : t.settings.darkAndroidDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.darkAndroid}
                  onToggle={() => {
                    const refused = !settings.darkAndroid && !setNativeDarkMode(isDark);
                    setDarkAndroidRefused(refused);
                    if (!refused) updateSettings({ darkAndroid: !settings.darkAndroid });
                  }}
                  label={t.settings.darkAndroid}
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.dayMap}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.mapLookDesc}
                </div>
              </div>
              <div className="sync-choice grid grid-cols-2 gap-1.5">
                {(['classic', 'light'] as const).map((look) => (
                  <button
                    key={look}
                    type="button"
                    onClick={() => updateSettings({ dayMap: look })}
                    className="sync-press px-3 min-h-[44px] rounded-lg border text-sm font-semibold"
                    style={{
                      backgroundColor:
                        settings.dayMap === look
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.dayMap === look ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.dayMap === look ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {t.settings.dayMaps[look]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.nightMap}
                </div>
              </div>
              <div className="sync-choice grid grid-cols-3 gap-1.5">
                {(['dimmed', 'black', 'navy'] as const).map((look) => (
                  <button
                    key={look}
                    type="button"
                    onClick={() => updateSettings({ nightMap: look })}
                    className="sync-press px-3 min-h-[44px] rounded-lg border text-sm font-semibold"
                    style={{
                      backgroundColor:
                        settings.nightMap === look
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.nightMap === look ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.nightMap === look ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {t.settings.nightMaps[look]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.carArrow}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.carArrowDesc}
                </div>
              </div>
              <div className="sync-choice grid grid-cols-3 gap-1.5">
                {(['flat', 'sharp', 'classic'] as const).map((look) => (
                  <button
                    key={look}
                    type="button"
                    onClick={() => updateSettings({ carArrow: look })}
                    className="sync-press px-3 py-1.5 rounded-lg border text-sm font-semibold flex flex-col items-center gap-1"
                    style={{
                      backgroundColor:
                        settings.carArrow === look
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.carArrow === look ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.carArrow === look ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    <svg
                      viewBox="-22 -21 44 41"
                      className="w-12 h-11"
                      aria-hidden="true"
                      dangerouslySetInnerHTML={{ __html: carArrowSvg(0, 45, look) }}
                    />
                    {t.settings.carArrows[look]}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex flex-col gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.uiScaleTitle}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-md text-[0.6875rem] font-mono-tabular font-bold"
                      style={{
                        backgroundColor: 'var(--sync-accent-soft)',
                        color: 'var(--sync-accent)',
                      }}
                    >
                      {t.settings.uiScaleActive}: {effectiveUiScalePercent}%
                    </span>
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.uiScaleDesc}
                  </div>
                </div>
              </div>
              <div className="sync-choice grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                {(['auto', 100, 115, 125, 135, 150] as UiScaleOption[]).map((opt) => {
                  const active = settings.uiScale === opt;
                  return (
                    <button
                      key={String(opt)}
                      type="button"
                      onClick={() => {
                        setScaleDraft(null);
                        updateSettings({ uiScale: opt });
                      }}
                      className="sync-press px-2 min-h-[2.75rem] rounded-lg border text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                      }}
                    >
                      {opt === 'auto' ? t.settings.uiScaleAuto : `${opt}%`}
                    </button>
                  );
                })}
              </div>

              <div
                className="flex items-center gap-2 sm:gap-3 p-2.5 rounded-xl border"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                }}
              >
                <button
                  type="button"
                  aria-label="-1%"
                  onClick={() => {
                    setScaleDraft(null);
                    updateSettings({
                      uiScale: Math.max(80, effectiveUiScalePercent - 1),
                    });
                  }}
                  className="sync-press flex items-center justify-center w-9 h-9 rounded-lg border text-base font-bold shrink-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  −
                </button>
                <input
                  type="range"
                  min={80}
                  max={160}
                  step={1}
                  aria-label={t.settings.uiScaleTitle}
                  value={effectiveUiScalePercent}
                  onChange={(e) => {
                    setScaleDraft(null);
                    updateSettings({ uiScale: Number(e.target.value) });
                  }}
                  className="flex-1 min-w-0 accent-[var(--sync-accent)]"
                />
                <button
                  type="button"
                  aria-label="+1%"
                  onClick={() => {
                    setScaleDraft(null);
                    updateSettings({
                      uiScale: Math.min(160, effectiveUiScalePercent + 1),
                    });
                  }}
                  className="sync-press flex items-center justify-center w-9 h-9 rounded-lg border text-base font-bold shrink-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  +
                </button>
                <div
                  className="flex items-center gap-0.5 px-2 h-9 rounded-lg border shrink-0"
                  style={{
                    backgroundColor: 'var(--sync-surface-raised)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <input
                    type="number"
                    min={80}
                    max={160}
                    step={1}
                    inputMode="numeric"
                    aria-label={t.settings.uiScaleTitle}
                    value={scaleDraft ?? String(effectiveUiScalePercent)}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setScaleDraft(raw);
                      const parsed = parseInt(raw, 10);
                      if (Number.isFinite(parsed) && parsed >= 80 && parsed <= 160) {
                        updateSettings({ uiScale: parsed });
                      }
                    }}
                    onBlur={() => {
                      if (scaleDraft !== null) {
                        const parsed = parseInt(scaleDraft, 10);
                        if (Number.isFinite(parsed)) {
                          updateSettings({
                            uiScale: Math.max(80, Math.min(160, parsed)),
                          });
                        }
                        setScaleDraft(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        (e.currentTarget as HTMLInputElement).blur();
                      }
                    }}
                    className="w-11 bg-transparent text-right font-mono-tabular text-sm font-bold outline-none"
                    style={{ color: 'var(--sync-ink)' }}
                  />
                  <span
                    className="font-mono-tabular text-xs font-bold"
                    style={{ color: 'var(--sync-ink-muted)' }}
                  >
                    %
                  </span>
                </div>
              </div>
            </div>

            <div
              className="flex flex-col gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.barHeightTitle}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.barHeightDesc}
                </div>
              </div>
              <div className="sync-choice grid grid-cols-3 gap-1.5">
                {(['low', 'medium', 'sync'] as BarHeight[]).map((opt) => {
                  const active = settings.barHeight === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateSettings({ barHeight: opt })}
                      className="sync-press px-2 min-h-[2.75rem] rounded-lg border text-xs sm:text-sm font-semibold"
                      style={{
                        backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                      }}
                    >
                      {t.settings.barHeights[opt]}
                    </button>
                  );
                })}
              </div>
              {canOpenAppsInWindow() && (
                <div className="sync-switch-row flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.hideTopBar}
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.hideTopBarDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.hideTopBarBesideWindow}
                    onToggle={() => updateSettings({ hideTopBarBesideWindow: !settings.hideTopBarBesideWindow })}
                    label={t.settings.hideTopBar}
                  />
                </div>
              )}
            </div>

            <FontChoice setting="uiFont" />
            <FontChoice setting="topBarFont" />

            <div className="sync-switch-row flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.brightText}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.brightTextDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.brightText}
                onToggle={() => updateSettings({ brightText: !settings.brightText })}
                label={t.settings.brightText}
              />
            </div>

            <div
              className="flex flex-col gap-3.5 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.brightnessMode}
                    </span>
                    <span
                      className="px-2 py-0.5 rounded-md text-xs font-mono-tabular font-bold"
                      style={{
                        backgroundColor: 'var(--sync-accent-soft)',
                        color: 'var(--sync-accent)',
                      }}
                    >
                      {t.settings.currentBrightness}:{' '}
                      {isAndroidApk && systemBrightness
                        ? `${systemBrightness.percent}%`
                        : `${effectiveBrightness}%`}
                    </span>
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                    {followsSun ? t.settings.brightnessSunDesc : t.settings.brightnessModeDesc}
                  </div>
                </div>
                {!followsSun && (
                  <div className="sync-choice grid grid-cols-2 gap-1.5 shrink-0">
                    {(
                      [
                        { id: 'auto' as BrightnessMode, label: t.settings.brightnessAuto },
                        { id: 'manual' as BrightnessMode, label: t.settings.brightnessManual },
                      ]
                    ).map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => updateSettings({ brightnessMode: id })}
                        className="sync-press px-3.5 min-h-[42px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                        style={{
                          backgroundColor:
                            settings.brightnessMode === id
                              ? 'var(--sync-accent)'
                              : 'var(--sync-surface-subtle)',
                          borderColor:
                            settings.brightnessMode === id
                              ? 'var(--sync-accent)'
                              : 'var(--sync-border)',
                          color: settings.brightnessMode === id ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2">
                <div>
                  <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.brightnessControllerTitle}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.brightnessControllerDesc}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(['app', 'system'] as const).map((ctrl) => {
                    const active = settings.brightnessController === ctrl;
                    return (
                      <button
                        key={ctrl}
                        type="button"
                        onClick={() => updateSettings({ brightnessController: ctrl })}
                        className="sync-press flex flex-col items-start gap-1 p-3 rounded-xl border text-left"
                        style={{
                          backgroundColor: active
                            ? 'var(--sync-accent-soft)'
                            : 'var(--sync-surface-subtle)',
                          borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                        }}
                      >
                        <div
                          className="text-xs sm:text-sm font-bold"
                          style={{ color: active ? 'var(--sync-accent)' : 'var(--sync-ink)' }}
                        >
                          {ctrl === 'app'
                            ? t.settings.brightnessControllerApp
                            : t.settings.brightnessControllerSystem}
                        </div>
                        <div className="text-xs sm:text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                          {ctrl === 'app'
                            ? t.settings.brightnessControllerAppDesc
                            : t.settings.brightnessControllerSystemDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {followsSun || settings.brightnessMode === 'auto' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className="p-3 rounded-xl border flex flex-col gap-2"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: isAtDayLevel ? 'var(--sync-accent)' : 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-bold flex items-center gap-1.5"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        <Sun className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                        <span>{t.settings.dayBrightness}</span>
                        {isAtDayLevel && (
                          <span
                            className="text-xs font-semibold"
                            style={{ color: 'var(--sync-accent)' }}
                          >
                            · {t.settings.activeNow}
                          </span>
                        )}
                      </span>
                      <span
                        className="font-mono-tabular text-xs font-bold"
                        style={{ color: 'var(--sync-accent)' }}
                      >
                        {settings.dayBrightness}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={settings.dayBrightness}
                      onChange={(e) => updateSettings({ dayBrightness: Number(e.target.value) })}
                      className="w-full accent-[var(--sync-accent)]"
                    />
                  </div>

                  <div
                    className="p-3 rounded-xl border flex flex-col gap-2"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: isAtNightLevel ? 'var(--sync-accent)' : 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-bold flex items-center gap-1.5"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        <Moon className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                        <span>{t.settings.nightBrightness}</span>
                        {isAtNightLevel && (
                          <span
                            className="text-xs font-semibold"
                            style={{ color: 'var(--sync-accent)' }}
                          >
                            · {t.settings.activeNow}
                          </span>
                        )}
                      </span>
                      <span
                        className="font-mono-tabular text-xs font-bold"
                        style={{ color: 'var(--sync-accent)' }}
                      >
                        {settings.nightBrightness}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={settings.nightBrightness}
                      onChange={(e) => updateSettings({ nightBrightness: Number(e.target.value) })}
                      className="w-full accent-[var(--sync-accent)]"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.backlightBrightness}
                    </span>
                    <span
                      className="font-mono-tabular text-sm font-bold"
                      style={{ color: 'var(--sync-accent)' }}
                    >
                      {settings.brightness}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.brightness}
                    onChange={(e) => updateSettings({ brightness: Number(e.target.value) })}
                    className="w-full accent-[var(--sync-accent)]"
                  />
                </div>
              )}

              {isAndroidApk && (
                <div
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: systemBrightness?.canWriteSettings
                      ? 'var(--sync-border)'
                      : 'var(--sync-accent)',
                  }}
                >
                  <div>
                    <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.systemBrightnessTitle}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {systemBrightness?.canWriteSettings
                        ? t.settings.systemBrightnessGranted
                        : t.settings.systemBrightnessPrompt}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openAndroidWriteSettings}
                    className="sync-press px-3.5 min-h-[40px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: systemBrightness?.canWriteSettings
                        ? 'var(--sync-surface)'
                        : 'var(--sync-accent)',
                      borderColor: systemBrightness?.canWriteSettings
                        ? 'var(--sync-border)'
                        : 'var(--sync-accent)',
                      color: systemBrightness?.canWriteSettings ? 'var(--sync-ink)' : 'var(--sync-on-color)',
                    }}
                  >
                    {systemBrightness?.canWriteSettings
                      ? t.common.enabled
                      : t.common.allowAccess}
                  </button>
                </div>
              )}
            </div>

            <div
              className="flex items-center justify-between pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.framePreviewTitle}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.framePreviewDesc}
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ preview1024x600: !settings.preview1024x600 })}
                className="sync-press w-[144px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.preview1024x600
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.preview1024x600
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.preview1024x600 ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                }}
              >
                {settings.preview1024x600 ? t.settings.frameBox : t.settings.fullScreen}
              </button>
            </div>

            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.adaptiveTempLine}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.adaptiveTempLineDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.adaptiveTempLine}
                onToggle={() =>
                  updateSettings({ adaptiveTempLine: !settings.adaptiveTempLine })
                }
                label={t.settings.adaptiveTempLine}
              />
            </div>

            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.showClimateTab}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.showClimateTabDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={climateTabVisible}
                onToggle={() =>
                  updateSettings({
                    showClimateTab: !climateTabVisible,
                    visibleDockTabs: { ...settings.visibleDockTabs, climate: !climateTabVisible },
                  })
                }
                label={t.settings.showClimateTab}
              />
            </div>

            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.showClimateTemps}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.showClimateTempsDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.showClimateTemps}
                onToggle={() =>
                  updateSettings({ showClimateTemps: !settings.showClimateTemps })
                }
                label={t.settings.showClimateTemps}
              />
            </div>

            {isAndroidApk && (
              <>
                <div
                  className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                  style={{ borderColor: 'var(--sync-border)' }}
                >
                  <div>
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.climatePopup}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.climatePopupDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.climatePopup}
                    onToggle={() => updateSettings({ climatePopup: !settings.climatePopup })}
                    label={t.settings.climatePopup}
                  />
                </div>
                <div
                  className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                  style={{ borderColor: 'var(--sync-border)' }}
                >
                  <div>
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.doorsPopup}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.doorsPopupDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.doorsPopup}
                    onToggle={() => updateSettings({ doorsPopup: !settings.doorsPopup })}
                    label={t.settings.doorsPopup}
                  />
                </div>
                <div
                  className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                  style={{ borderColor: 'var(--sync-border)' }}
                >
                  <div>
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.headlightsLamp}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.headlightsLampDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.headlightsLamp}
                    onToggle={() => updateSettings({ headlightsLamp: !settings.headlightsLamp })}
                    label={t.settings.headlightsLamp}
                  />
                </div>
                <div
                  className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                  style={{ borderColor: 'var(--sync-border)' }}
                >
                  <div>
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.headlightsReminder}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.headlightsReminderDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.headlightsReminder}
                    onToggle={() => updateSettings({ headlightsReminder: !settings.headlightsReminder })}
                    label={t.settings.headlightsReminder}
                  />
                </div>
                {settings.headlightsReminder && (
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-semibold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.headlightsReminderSpeed}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      {[5, 10, 15, 20].map((kmh) => {
                        const active = settings.headlightsReminderKmh === kmh;
                        return (
                          <button
                            key={kmh}
                            type="button"
                            aria-pressed={active}
                            onClick={() => updateSettings({ headlightsReminderKmh: kmh })}
                            className="sync-press w-11 min-h-[42px] rounded-lg border text-xs font-semibold"
                            style={{
                              backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                              borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                              color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                            }}
                          >
                            {kmh}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div
                  className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                  style={{ borderColor: 'var(--sync-border)' }}
                >
                  <div>
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.carWarnings}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.carWarningsDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.carWarnings}
                    onToggle={() => updateSettings({ carWarnings: !settings.carWarnings })}
                    label={t.settings.carWarnings}
                  />
                </div>
                {(settings.climatePopup || settings.doorsPopup || settings.headlightsReminder || settings.carWarnings) && (
                  <div
                    className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                    style={{ borderColor: 'var(--sync-border)' }}
                  >
                    <div>
                      <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {t.settings.carPopupsOverApps}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {t.settings.carPopupsOverAppsDesc}
                      </div>
                    </div>
                    <OnOffSwitch
                      isOn={settings.carPopupsOverApps && phonePermissions.overlay}
                      onToggle={() => {
                        if (phonePermissions.overlay) {
                          updateSettings({ carPopupsOverApps: !settings.carPopupsOverApps });
                        } else {
                          updateSettings({ carPopupsOverApps: true });
                          openOverlayPermission();
                        }
                      }}
                      label={t.settings.carPopupsOverApps}
                    />
                  </div>
                )}
              </>
            )}

            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.speedLimitMode}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.speedLimitModeDesc}
                </div>
              </div>
              <div className="sync-choice grid grid-cols-3 gap-1.5 shrink-0 sm:w-[20.5rem]">
                {(
                  [
                    { id: 'off' as SpeedLimitMode, label: t.settings.speedLimitOff },
                    { id: 'widgets' as SpeedLimitMode, label: t.settings.speedLimitWidgets },
                    { id: 'topbar' as SpeedLimitMode, label: t.settings.speedLimitTopBar },
                  ]
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateSettings({ speedLimitMode: id })}
                    className="sync-press px-3 min-h-[42px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor:
                        settings.speedLimitMode === id
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.speedLimitMode === id ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.speedLimitMode === id ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {settings.speedLimitMode !== 'off' && (
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.signAtNight}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.signAtNightDesc}
                  </div>
                </div>
                <div className="sync-choice grid grid-cols-4 gap-1.5 shrink-0 sm:w-[27.46rem]">
                  {SIGNS_AT_NIGHT.map((look) => {
                    const active = settings.signAtNight === look;
                    return (
                      <button
                        key={look}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateSettings({ signAtNight: look })}
                        className="sync-press flex flex-col items-center justify-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap"
                        style={{
                          backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                          borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                          color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                        }}
                      >
                        {/* As at night, also while the light theme is on */}
                        <span className="dark flex">
                          <SpeedLimitSign limitKmh={50} units={settings.units} size="xs" atNight={look} />
                        </span>
                        {t.settings.signLooks[look]}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {settings.speedLimitMode !== 'off' && (
              <div
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.overspeedTitle}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.overspeedDesc}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 shrink-0">
                  {[0, 5, 10, 15, 20].map((kmh) => {
                    const active = settings.overspeedToleranceKmh === kmh;
                    return (
                      <button
                        key={kmh}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateSettings({ overspeedToleranceKmh: kmh })}
                        className="sync-press w-11 min-h-[42px] rounded-lg border text-xs font-semibold"
                        style={{
                          backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                          borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                          color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                        }}
                      >
                        +{kmh}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={settings.overspeedSound}
                    onClick={() => updateSettings({ overspeedSound: !settings.overspeedSound })}
                    className="sync-press flex items-center gap-1.5 px-3 min-h-[42px] rounded-lg border text-xs font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor: settings.overspeedSound
                        ? 'var(--sync-accent)'
                        : 'var(--sync-surface-subtle)',
                      borderColor: settings.overspeedSound
                        ? 'var(--sync-accent)'
                        : 'var(--sync-border)',
                      color: settings.overspeedSound ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>
                      {t.settings.overspeedSound}:{' '}
                      {settings.overspeedSound ? t.common.on : t.common.off}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div
              className="flex items-center justify-between pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.calmScreen}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.calmScreenDesc}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCalmScreen(true)}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Moon className="w-4 h-4" />
                <span>{t.settings.activateCalmScreen}</span>
              </button>
            </div>
          </div>
        )}

        {section === 'appearance' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-6">
            <div>
              <div className="text-base font-bold mb-2.5" style={{ color: 'var(--sync-ink)' }}>
                {t.settings.oemColorSkin}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'sync34',
                      swatchBg: '#105dab',
                      dockPreview: '#eef4fb',
                      showDockStrip: false,
                    },
                    {
                      id: 'sync34-my20',
                      swatchBg: 'linear-gradient(135deg, #42a0ff 0%, #1058b0 60%, #072c61 100%)',
                      dockPreview: 'linear-gradient(90deg, #1b6dc9 0%, #0a3c7d 100%)',
                      showDockStrip: true,
                    },
                    {
                      id: 'sync34-my20-oled',
                      swatchBg: 'linear-gradient(180deg, #000000 0%, #090b10 100%)',
                      dockPreview: 'linear-gradient(90deg, #186bd1 0%, #092654 100%)',
                      showDockStrip: true,
                    },
                    {
                      id: 'sync34-my20-navy-oled',
                      swatchBg: 'linear-gradient(180deg, #e7f1fc 0%, #c8dcf3 100%)',
                      dockPreview:
                        'linear-gradient(90deg, #ffffff 0%, #ffffff 34%, #0d234d 34%, #071533 100%)',
                      showDockStrip: true,
                    },
                    {
                      id: 'sync34-my20-black',
                      swatchBg: '#000000',
                      dockPreview:
                        'linear-gradient(90deg, #242429 0%, #242429 34%, #000000 34%, #000000 100%)',
                      showDockStrip: true,
                    },
                    {
                      id: 'sync34-my20-black-navy',
                      swatchBg: '#000000',
                      dockPreview:
                        'linear-gradient(90deg, #2082ea 0%, #145bb8 34%, #0b2047 34%, #051128 100%)',
                      showDockStrip: true,
                    },
                    {
                      id: 'sync34-my20-sync4',
                      swatchBg: 'radial-gradient(circle at 55% 35%, #103f73 0%, #061e3a 60%, #020f20 100%)',
                      dockPreview:
                        'linear-gradient(90deg, #0a66d8 0%, #0a66d8 34%, #0a0f18 34%, #0a0f18 100%)',
                      showDockStrip: true,
                    },
                    {
                      id: 'performance',
                      swatchBg: '#c8252b',
                      dockPreview: '#18181b',
                      showDockStrip: false,
                    },
                    {
                      id: 'lincoln',
                      swatchBg: '#8e6132',
                      dockPreview: '#1a1816',
                      showDockStrip: false,
                    },
                  ] as Array<{
                    id: SkinVariant;
                    swatchBg: string;
                    dockPreview: string;
                    showDockStrip: boolean;
                  }>
                ).map((sk) => {
                  const active = settings.skin === sk.id;
                  const meta = t.settings.skins[sk.id];
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => updateSettings({ skin: sk.id })}
                      className="sync-press p-4 rounded-xl border text-left flex flex-col gap-2"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent-soft)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-9 h-9 rounded-lg shrink-0 border border-white/20 overflow-hidden flex flex-col justify-end"
                          style={{ background: sk.swatchBg }}
                        >
                          {sk.showDockStrip && (
                            <span
                              className="w-full h-2.5 border-t border-cyan-300/80"
                              style={{ background: sk.dockPreview }}
                            />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                            {meta.label}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                            {meta.desc}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                {t.settings.iconStyleTitle}
              </div>
              <div className="text-xs mb-3" style={{ color: 'var(--sync-ink-muted)' }}>
                {t.settings.iconStyleDesc}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'modern' as IconStyle,
                      label: t.settings.iconStyleModern,
                      desc: t.settings.iconStyleModernDesc,
                    },
                    {
                      id: 'sync34' as IconStyle,
                      label: t.settings.iconStyleSync34,
                      desc: t.settings.iconStyleSync34Desc,
                    },
                    {
                      id: 'sync34-my20' as IconStyle,
                      label: t.settings.iconStyleSync34My20,
                      desc: t.settings.iconStyleSync34My20Desc,
                    },
                    {
                      id: 'sync-car' as IconStyle,
                      label: t.settings.iconStyleCar,
                      desc: t.settings.iconStyleCarDesc,
                    },
                  ]
                ).map((opt) => {
                  const active = settings.iconStyle === opt.id;
                  const previewTabs: DockTabId[] = [
                    'audio',
                    'climate',
                    'phone',
                    'nav',
                    'projection',
                    'apps',
                    'settings',
                  ];
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateSettings({ iconStyle: opt.id })}
                      className="sync-press p-3 rounded-xl border text-left flex flex-col justify-between gap-2.5"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent-soft)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                      }}
                    >
                      <div>
                        <div className="font-display text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                          {opt.label}
                        </div>
                        <div className="text-xs leading-snug mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                          {opt.desc}
                        </div>
                      </div>
                      <div
                        className="flex items-center justify-between gap-1 px-2 py-2 rounded-lg border"
                        style={{
                          backgroundColor: 'var(--sync-surface)',
                          borderColor: 'var(--sync-border)',
                          color: active ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                        }}
                      >
                        {previewTabs.map((tabName) => (
                          <SyncTabIcon
                            key={tabName}
                            name={tabIcon(tabName, settings.projectionKind)}
                            iconStyle={opt.id}
                            className="w-[17px] h-[17px]"
                            active={active && tabName === 'nav'}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              className="flex flex-col gap-3.5 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div className="sync-switch-row flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.dockSlideTitle}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.dockSlideDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.dockSlideAnimation}
                  onToggle={() =>
                    updateSettings({ dockSlideAnimation: !settings.dockSlideAnimation })
                  }
                  label={t.settings.dockSlideTitle}
                />
              </div>

              {settings.dockSlideAnimation && (
                <div
                  className="flex flex-col gap-3 p-3.5 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {t.settings.dockSlideSpeedTitle}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {t.settings.dockSlideSpeedDesc}
                      </div>
                    </div>
                    <span
                      className="text-sm font-bold tabular-nums shrink-0 px-2.5 py-1 rounded-md border"
                      style={{
                        backgroundColor: 'var(--sync-surface)',
                        borderColor: 'var(--sync-border)',
                        color: 'var(--sync-accent)',
                      }}
                    >
                      {settings.dockSlideDurationMs} ms
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { ms: 180, label: t.settings.dockSlideSpeedFast },
                      { ms: 280, label: t.settings.dockSlideSpeedDefault },
                      { ms: 420, label: t.settings.dockSlideSpeedSlower },
                      { ms: 600, label: t.settings.dockSlideSpeedSlow },
                    ].map((preset) => {
                      const active = settings.dockSlideDurationMs === preset.ms;
                      return (
                        <button
                          key={preset.ms}
                          type="button"
                          onClick={() => updateSettings({ dockSlideDurationMs: preset.ms })}
                          className="sync-press flex flex-col items-center justify-center px-2 py-2 min-h-[46px] rounded-lg border text-center"
                          style={{
                            backgroundColor: active
                              ? 'var(--sync-accent)'
                              : 'var(--sync-surface)',
                            borderColor: active
                              ? 'var(--sync-accent)'
                              : 'var(--sync-border)',
                            color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                          }}
                        >
                          <span className="text-xs font-bold leading-tight whitespace-nowrap">
                            {preset.label}
                          </span>
                          <span
                            className="text-xs tabular-nums leading-tight mt-0.5"
                            style={{
                              color: active
                                ? 'rgba(255, 255, 255, 0.85)'
                                : 'var(--sync-ink-muted)',
                            }}
                          >
                            {preset.ms} ms
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-3 pt-0.5">
                    <span
                      className="text-xs font-semibold tabular-nums shrink-0"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      140 ms
                    </span>
                    <input
                      type="range"
                      min={140}
                      max={1000}
                      step={20}
                      value={settings.dockSlideDurationMs}
                      aria-label={t.settings.dockSlideSpeedTitle}
                      onChange={(e) =>
                        updateSettings({ dockSlideDurationMs: Number(e.target.value) })
                      }
                      className="flex-1 h-2 rounded-full appearance-none cursor-pointer accent-[var(--sync-accent)]"
                      style={{ backgroundColor: 'var(--sync-border-strong)' }}
                    />
                    <span
                      className="text-xs font-semibold tabular-nums shrink-0"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      1000 ms
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Dock Visible Tabs Customization */}
            {(() => {
              const visibleDockCount = availableDockTabs.filter(
                (tabId) => tabId === 'settings' || settings.visibleDockTabs[tabId] !== false
              ).length;
              return (
                <div
                  className="flex flex-col gap-3 pt-4 border-t"
                  style={{ borderColor: 'var(--sync-border)' }}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {t.settings.dockTabsTitle}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {t.settings.dockTabsDesc}
                      </div>
                    </div>
                    <span
                      className="text-xs font-semibold tabular-nums shrink-0"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      {visibleDockCount}/{availableDockTabs.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {availableDockTabs.map((tabId) => {
                      const isLocked = tabId === 'settings';
                      const enabled = isLocked || settings.visibleDockTabs[tabId] !== false;
                      const cannotHide = isLocked || (enabled && visibleDockCount <= 2);
                      return (
                        <div
                          key={tabId}
                          className="sync-switch-row flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border"
                          style={{
                            backgroundColor: 'var(--sync-surface-subtle)',
                            borderColor: enabled ? 'var(--sync-border-strong)' : 'var(--sync-border)',
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="shrink-0"
                              style={{
                                color: enabled ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                              }}
                            >
                              <SyncTabIcon
                                name={tabIcon(tabId, settings.projectionKind)}
                                iconStyle={settings.iconStyle}
                                className="w-4 h-4"
                              />
                            </span>
                            <span
                              className="text-sm font-semibold truncate"
                              style={{
                                color: enabled ? 'var(--sync-ink)' : 'var(--sync-ink-muted)',
                              }}
                            >
                              {t.dock[tabIcon(tabId, settings.projectionKind)]}
                            </span>
                          </div>
                          <OnOffSwitch
                            isOn={enabled}
                            onToggle={() => toggleDockTabVisible(tabId)}
                            label={t.dock[tabIcon(tabId, settings.projectionKind)]}
                            disabled={cannotHide}
                          />
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-xs font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.dockTabsLockedHint}
                  </div>
                  {availableDockTabs.includes('projection') && (
                    <div className="flex half:flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                          {t.settings.projectionKind}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                          {t.settings.projectionKindDesc}
                        </div>
                      </div>
                      <div className="sync-choice grid grid-cols-2 gap-1.5 shrink-0">
                        {(['android-auto', 'carplay'] as const).map((kind) => {
                          const active = settings.projectionKind === kind;
                          const icon = tabIcon('projection', kind);
                          return (
                            <button
                              key={kind}
                              type="button"
                              aria-pressed={active}
                              onClick={() => updateSettings({ projectionKind: kind })}
                              className="sync-press px-3.5 min-h-[44px] rounded-lg border text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap"
                              style={{
                                backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                                borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                                color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                              }}
                            >
                              <SyncTabIcon name={icon} iconStyle={settings.iconStyle} className="w-5 h-5" />
                              {t.dock[icon]}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Home Screen Right Column: Audio & Apps Only Mode */}
            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.homeHidePhoneTitle}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.homeHidePhoneDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.homeHidePhoneCard}
                onToggle={() =>
                  updateSettings({ homeHidePhoneCard: !settings.homeHidePhoneCard })
                }
                label={t.settings.homeHidePhoneTitle}
              />
            </div>

            <div
              className="flex flex-col gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.appTilesTitle}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.appTilesDesc}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['homeFrames', 'homeNames', 'menuFrames', 'menuNames'] as const).map((key) => (
                  <div
                    key={key}
                    className="sync-switch-row flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border"
                    style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)' }}
                  >
                    <span className="text-sm font-semibold min-w-0" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.appTiles[key]}
                    </span>
                    <OnOffSwitch
                      isOn={settings.appTiles[key]}
                      onToggle={() =>
                        updateSettings({ appTiles: { ...settings.appTiles, [key]: !settings.appTiles[key] } })
                      }
                      label={t.settings.appTiles[key]}
                    />
                  </div>
                ))}
              </div>
            </div>

            <AppIconCard />

            <div
              className="pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div className="text-base font-bold mb-2.5" style={{ color: 'var(--sync-ink)' }}>
                {t.settings.bootLogo}
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {(['oval', 'st', 'raptor', 'mustang', 'bronco', 'minimal'] as BootLogo[]).map(
                  (logo) => (
                    <button
                      key={logo}
                      type="button"
                      onClick={() => updateSettings({ bootLogo: logo })}
                      className="sync-press min-h-[46px] rounded-lg border text-xs font-bold uppercase"
                      style={{
                        backgroundColor:
                          settings.bootLogo === logo
                            ? 'var(--sync-accent)'
                            : 'var(--sync-surface-subtle)',
                        borderColor:
                          settings.bootLogo === logo ? 'var(--sync-accent)' : 'var(--sync-border)',
                        color: settings.bootLogo === logo ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                      }}
                    >
                      {logo}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {section === 'clock' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="flex half:flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.language}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.languageDesc}
                </div>
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'pl', label: 'Polski' },
                    { id: 'en', label: 'English' },
                  ] as Array<{ id: AppLanguage; label: string }>
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateSettings({ language: id })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor:
                        lang === id ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                      borderColor: lang === id ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: lang === id ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex half:flex-wrap items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.clockFormat}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.clockFormatDesc}
                </div>
              </div>
              <div className="flex gap-1.5">
                {[false, true].map((is24) => (
                  <button
                    key={String(is24)}
                    type="button"
                    onClick={() => updateSettings({ clock24h: is24 })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor:
                        settings.clock24h === is24
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.clock24h === is24 ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.clock24h === is24 ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {is24 ? t.settings.hour24 : t.settings.hour12}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex half:flex-wrap items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.measurementUnits}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.measurementUnitsDesc}
                </div>
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: 'metric', label: t.settings.metricLabel },
                    { id: 'imperial', label: t.settings.imperialLabel },
                  ] as const
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateSettings({ units: id })}
                    className="sync-press px-4 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                    style={{
                      backgroundColor:
                        settings.units === id ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                      borderColor:
                        settings.units === id ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: settings.units === id ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'audio' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            {/* Direct Shortcut to Head-Unit Native DSP / Equalizer */}
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border"
              style={{
                backgroundColor: 'var(--sync-accent-soft)',
                borderColor: 'var(--sync-accent)',
              }}
            >
              <div className="min-w-0">
                <div
                  className="text-base font-bold flex items-center gap-2"
                  style={{ color: 'var(--sync-ink)' }}
                >
                  <AudioLines className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span>{t.audio.dspOpenTitle}</span>
                </div>
                <div className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.audio.dspOpenDesc}
                </div>
                {nativeDspPackage && (
                  <div
                    className="text-xs font-mono-tabular mt-1 font-semibold"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    {t.audio.dspDetectedPkg}: {nativeDspPackage}
                  </div>
                )}
                {dspFeedback && (
                  <div
                    className="text-xs font-semibold mt-1"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    {dspFeedback}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  const ok = openNativeDspEq();
                  if (!ok) {
                    setDspFeedback(t.audio.dspFallbackNotice);
                    window.setTimeout(() => setDspFeedback(null), 3000);
                  }
                }}
                className="sync-press shrink-0 flex items-center justify-center gap-2 px-4 min-h-[46px] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <ExternalLink className="w-4 h-4 shrink-0" />
                <span>{t.audio.dspOpenBtn}</span>
              </button>
            </div>

            {/* Enable / Disable Audio & Music Sources */}
            {(() => {
              const sourceMeta: Record<
                AudioSource,
                { label: string; Icon: React.FC<{ className?: string; style?: React.CSSProperties }> }
              > = {
                fm: { label: 'FM', Icon: Radio },
                am: { label: 'AM', Icon: Radio },
                netradio: { label: t.audio.netRadioSource, Icon: Globe },
                media: { label: t.audio.nowPlayingSource, Icon: Disc3 },
                spotify: { label: 'Spotify', Icon: Music2 },
                youtube: { label: 'YouTube', Icon: Youtube },
                ytmusic: { label: 'YouTube Music', Icon: CirclePlay },
                projection: { label: t.dock[tabIcon('projection', settings.projectionKind)], Icon: ProjectionSourceIcon },
                bluetooth: { label: 'Bluetooth', Icon: Bluetooth },
                usb: { label: 'USB', Icon: Usb },
              };
              const enabledCount = availableAudioSources.filter(
                (src) => settings.enabledAudioSources[src] !== false
              ).length;
              return (
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {t.settings.audioSourcesTitle}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {t.settings.audioSourcesDesc}
                      </div>
                    </div>
                    <span
                      className="text-xs font-semibold tabular-nums shrink-0"
                      style={{ color: 'var(--sync-ink-muted)' }}
                    >
                      {enabledCount}/{availableAudioSources.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {availableAudioSources.map((srcId) => {
                      const { label, Icon } = sourceMeta[srcId];
                      const enabled = settings.enabledAudioSources[srcId] !== false;
                      const isLastEnabled = enabled && enabledCount <= 1;
                      return (
                        <div
                          key={srcId}
                          className="sync-switch-row flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border"
                          style={{
                            backgroundColor: 'var(--sync-surface-subtle)',
                            borderColor: enabled ? 'var(--sync-border-strong)' : 'var(--sync-border)',
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Icon
                              className="w-4 h-4 shrink-0"
                              style={{
                                color: enabled ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
                              }}
                            />
                            <span
                              className="text-sm font-semibold truncate"
                              style={{
                                color: enabled ? 'var(--sync-ink)' : 'var(--sync-ink-muted)',
                              }}
                            >
                              {label}
                            </span>
                          </div>
                          <OnOffSwitch
                            isOn={enabled}
                            onToggle={() => toggleAudioSourceEnabled(srcId)}
                            label={label}
                            disabled={isLastEnabled}
                            title={isLastEnabled ? t.settings.audioSourcesMinHint : undefined}
                          />
                        </div>
                      );
                    })}
                  </div>
                  {enabledCount <= 1 && (
                    <div className="text-xs font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.audioSourcesMinHint}
                    </div>
                  )}
                </div>
              );
            })()}

            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.coverOnRight}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.coverOnRightDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.coverOnRight}
                onToggle={() => updateSettings({ coverOnRight: !settings.coverOnRight })}
                label={t.settings.coverOnRight}
              />
            </div>

            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.autoResumeRadioTitle}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.autoResumeRadioDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.resumeRadioAfterIgnition}
                onToggle={() =>
                  updateSettings({ resumeRadioAfterIgnition: !settings.resumeRadioAfterIgnition })
                }
                label={t.settings.autoResumeRadioTitle}
              />
            </div>

            {isAndroidApk && (
              <div
                className="sync-switch-row flex items-center justify-between gap-3 pt-4 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.doorQuiet}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.doorQuietDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.doorQuiet}
                  onToggle={() => updateSettings({ doorQuiet: !settings.doorQuiet })}
                  label={t.settings.doorQuiet}
                />
              </div>
            )}
            {isAndroidApk && settings.doorQuiet && (
              <div
                className="sync-switch-row flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.doorQuietResume}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.doorQuietResumeDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.doorQuietResume}
                  onToggle={() => updateSettings({ doorQuietResume: !settings.doorQuietResume })}
                  label={t.settings.doorQuietResume}
                />
              </div>
            )}

            {(settings.headlightsReminder || settings.carWarnings) && (
              <div
                className="sync-switch-row flex items-center justify-between gap-3 pt-4 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.warningSound}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.warningSoundDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.warningSound}
                  onToggle={() => {
                    // Lets the driver hear what it is
                    if (!settings.warningSound) window.Sync3Android?.playWarningChime?.();
                    updateSettings({ warningSound: !settings.warningSound });
                  }}
                  label={t.settings.warningSound}
                />
              </div>
            )}

            <div
              className="sync-switch-row flex items-center justify-between gap-3 pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.touchTone}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.touchToneDesc}
                </div>
              </div>
              <OnOffSwitch
                isOn={settings.touchBeep}
                onToggle={() => updateSettings({ touchBeep: !settings.touchBeep })}
                label={t.settings.touchTone}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.speedCompVolume}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.speedCompVolumeDesc}
                </div>
              </div>
              <div className="sync-choice grid grid-cols-4 gap-1.5 shrink-0">
                {(['off', 'low', 'medium', 'high'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updateSound({ speedComp: lvl })}
                    className="sync-press px-2 min-h-[44px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor:
                        sound.speedComp === lvl
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        sound.speedComp === lvl ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: sound.speedComp === lvl ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                    }}
                  >
                    {t.settings.speedCompLevels[lvl]}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex flex-col gap-2.5 pt-3 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.volumeControlUi}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.volumeControlUiDesc}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(['internal', 'system'] as const).map((mode) => {
                  const active = settings.volumeControlMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => updateSettings({ volumeControlMode: mode })}
                      className="sync-press flex flex-col items-start gap-1 p-3.5 rounded-xl border text-left"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent-soft)'
                          : 'var(--sync-surface-subtle)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                      }}
                    >
                      <div
                        className="text-sm font-bold"
                        style={{ color: active ? 'var(--sync-accent)' : 'var(--sync-ink)' }}
                      >
                        {mode === 'internal'
                          ? t.settings.volumeInternalKnob
                          : t.settings.volumeSystemBar}
                      </div>
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {mode === 'internal'
                          ? t.settings.volumeInternalKnobDesc
                          : t.settings.volumeSystemBarDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
              {isAndroidApk && settings.volumeControlMode === 'internal' && (
                <div className="sync-switch-row flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.volumeOverApps}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.volumeOverAppsDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.volumeOverApps && phonePermissions.overlay}
                    label={t.settings.volumeOverApps}
                    onToggle={() => {
                      if (phonePermissions.overlay) {
                        updateSettings({ volumeOverApps: !settings.volumeOverApps });
                      } else {
                        updateSettings({ volumeOverApps: true });
                        openOverlayPermission();
                      }
                    }}
                  />
                </div>
              )}
            </div>

            {isAndroidApk && (
              <div
                className="flex half:flex-wrap items-center justify-between gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.liveNowPlaying}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {phonePermissions.mediaListener
                      ? t.settings.liveNowPlayingGranted
                      : t.settings.liveNowPlayingPrompt}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openAndroidMediaAccessSettings}
                  className="sync-press px-4 min-h-[44px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: phonePermissions.mediaListener
                      ? 'var(--sync-surface-subtle)'
                      : 'var(--sync-accent)',
                    borderColor: phonePermissions.mediaListener
                      ? 'var(--sync-border)'
                      : 'var(--sync-accent)',
                    color: phonePermissions.mediaListener ? 'var(--sync-ink)' : 'var(--sync-on-color)',
                  }}
                >
                  {phonePermissions.mediaListener ? t.common.enabled : t.settings.enableAccess}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('audio')}
              className="sync-press self-start flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white"
              style={{ backgroundColor: 'var(--sync-accent)' }}
            >
              <Sliders className="w-4 h-4" />
              <span>{t.settings.openAudioTone}</span>
            </button>
          </div>
        )}

        {section === 'connectivity' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3 px-[calc(1rem+1px)]">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.inVehicleWifi}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {settings.wifiConnected
                    ? `${t.settings.connectedTo} ${settings.wifiSsid}`
                    : t.settings.disconnected}
                </div>
              </div>
              <button
                type="button"
                onClick={() => updateSettings({ wifiConnected: !settings.wifiConnected })}
                className="sync-press w-[9.5rem] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.wifiConnected
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.wifiConnected ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: settings.wifiConnected ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                }}
              >
                {settings.wifiConnected ? t.settings.wifiOn : t.settings.wifiOff}
              </button>
            </div>

            {isAndroidApk && (
              <div className="flex items-center justify-between gap-3 px-[calc(1rem+1px)]">
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.callOverlayTitle}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.callOverlayDesc}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openOverlayPermission}
                  className="sync-press w-[9.5rem] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                  style={{
                    backgroundColor: phonePermissions.overlay
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface-subtle)',
                    borderColor: phonePermissions.overlay
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border)',
                    color: phonePermissions.overlay ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  {phonePermissions.overlay ? t.common.enabled : t.common.enable}
                </button>
              </div>
            )}

            <ShareReceiverCard />

            {/* Auto-switch Bluetooth calls from car mic to phone speaker */}
            <div
              className="sync-switch-row flex items-center justify-between gap-3 p-4 rounded-xl border"
              style={{
                backgroundColor: settings.autoSwitchCallToSpeaker
                  ? 'var(--sync-accent-soft)'
                  : 'var(--sync-surface-subtle)',
                borderColor: settings.autoSwitchCallToSpeaker
                  ? 'var(--sync-accent)'
                  : 'var(--sync-border)',
              }}
            >
              <div className="min-w-0">
                <div className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--sync-ink)' }}>
                  <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                  <span>{t.phone.autoSpeakerTitle}</span>
                </div>
                <div className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.phone.autoSpeakerDesc}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <OnOffSwitch
                  isOn={settings.autoSwitchCallToSpeaker}
                  onToggle={() =>
                    updateSettings({
                      autoSwitchCallToSpeaker: !settings.autoSwitchCallToSpeaker,
                    })
                  }
                  label={t.phone.autoSpeakerTitle}
                />
                <button
                  type="button"
                  onClick={() => transferCallToPhoneSpeaker()}
                  className="sync-press w-[9.5rem] px-2 min-h-[44px] rounded-lg border text-xs font-semibold whitespace-nowrap text-center"
                  style={{
                    backgroundColor: 'var(--sync-surface)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  {t.phone.switchToPhoneNow}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-sm font-bold flex items-center gap-2 px-[calc(1rem+1px)]" style={{ color: 'var(--sync-ink)' }}>
                <Bluetooth className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                <span>{t.settings.bluetoothDevices}</span>
              </div>
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: d.connected ? 'var(--sync-accent)' : 'var(--sync-border)',
                  }}
                >
                  <div>
                    <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {d.name}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {d.connected ? t.common.connected : t.common.paired}
                      {d.battery >= 0 ? ` · ${t.common.battery} ${phoneBatteryText(d)}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => connectDevice(d.id)}
                    className="sync-press w-[9.5rem] shrink-0 px-3 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap text-center"
                    style={{
                      backgroundColor: d.connected ? 'var(--sync-danger)' : 'var(--sync-accent)',
                    }}
                  >
                    {d.connected ? t.common.disconnect : t.common.connect}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {section === 'vehicle' && <CarBatteryRow />}
        {section === 'vehicle' && <DefaultLauncherCard />}
        {section === 'vehicle' && <UpdateCard />}
        {section === 'vehicle' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            {/* Ignition / Wake Auto-Start */}
            <div
              className="p-4 rounded-xl border flex flex-col gap-3.5"
              style={{
                backgroundColor: settings.autoStartEnabled
                  ? 'var(--sync-accent-soft)'
                  : 'var(--sync-surface-subtle)',
                borderColor: settings.autoStartEnabled
                  ? 'var(--sync-accent)'
                  : 'var(--sync-border)',
              }}
            >
              <div className="sync-switch-row flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div
                    className="text-base font-bold flex items-center gap-2"
                    style={{ color: 'var(--sync-ink)' }}
                  >
                    <Power className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                    <span>{t.settings.autoStartTitle}</span>
                  </div>
                  <div className="text-xs mt-0.5 leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.autoStartDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.autoStartEnabled}
                  onToggle={() =>
                    updateSettings({ autoStartEnabled: !settings.autoStartEnabled })
                  }
                  label={t.settings.autoStartTitle}
                />
              </div>

              {/* Apps Picker */}
              {(() => {
                const q = autoStartQuery.trim().toLowerCase();
                const filtered = q
                  ? autoStartCandidates.filter(
                      (a) =>
                        a.name.toLowerCase().includes(q) ||
                        a.packageName.toLowerCase().includes(q)
                    )
                  : autoStartCandidates;
                const limit = autoStartShowAll || q ? filtered.length : 8;
                const visibleList = filtered.slice(0, limit);
                const selectedCount = settings.autoStartPackages.length;

                return (
                  <div
                    className="flex flex-col gap-2.5 pt-3 border-t"
                    style={{ borderColor: 'var(--sync-border)' }}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-xs font-bold" style={{ color: 'var(--sync-ink)' }}>
                        {t.settings.autoStartAppsLabel}
                      </span>
                      <span
                        className="text-xs font-semibold font-mono-tabular"
                        style={{ color: 'var(--sync-accent)' }}
                      >
                        {selectedCount}/6 {t.settings.autoStartSelectedCount}
                      </span>
                    </div>

                    {autoStartCandidates.length > 8 && (
                      <div className="relative">
                        <Search
                          className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          style={{ color: 'var(--sync-ink-muted)' }}
                        />
                        <input
                          type="text"
                          value={autoStartQuery}
                          onChange={(e) => setAutoStartQuery(e.target.value)}
                          placeholder={t.settings.autoStartSearchPlaceholder}
                          className="w-full pl-8 pr-3 h-9 rounded-lg border text-xs font-medium outline-none"
                          style={{
                            backgroundColor: 'var(--sync-surface)',
                            borderColor: 'var(--sync-border)',
                            color: 'var(--sync-ink)',
                          }}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto">
                      {visibleList.map((item) => {
                        const selected = settings.autoStartPackages.includes(item.packageName);
                        const atLimit = !selected && selectedCount >= 6;
                        const iconUrl = getAppIconUrl(item.packageName);
                        return (
                          <button
                            key={item.packageName}
                            type="button"
                            disabled={atLimit}
                            onClick={() => toggleAutoStartPackage(item.packageName)}
                            className={`sync-press flex items-center justify-between gap-2 px-2.5 min-h-[42px] rounded-lg border text-left ${
                              atLimit ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                            style={{
                              backgroundColor: selected
                                ? 'var(--sync-accent)'
                                : 'var(--sync-surface)',
                              borderColor: selected
                                ? 'var(--sync-accent)'
                                : 'var(--sync-border)',
                              color: selected ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                            }}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {iconUrl ? (
                                <img
                                  src={iconUrl}
                                  alt=""
                                  className="w-5 h-5 rounded object-cover shrink-0"
                                />
                              ) : (
                                <span
                                  className="w-5 h-5 rounded flex items-center justify-center text-xs font-bold shrink-0"
                                  style={{
                                    backgroundColor: selected
                                      ? 'rgba(255,255,255,0.2)'
                                      : 'var(--sync-surface-subtle)',
                                    color: selected ? 'var(--sync-on-color)' : 'var(--sync-accent)',
                                  }}
                                >
                                  {item.name.slice(0, 1).toUpperCase()}
                                </span>
                              )}
                              <span className="text-xs font-semibold truncate">{item.name}</span>
                            </div>
                            {selected && <Check className="w-4 h-4 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>

                    {!q && autoStartCandidates.length > 8 && (
                      <button
                        type="button"
                        onClick={() => setAutoStartShowAll((v) => !v)}
                        className="sync-press self-start text-xs font-semibold px-2.5 py-1 rounded-md border"
                        style={{
                          backgroundColor: 'var(--sync-surface)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-accent)',
                        }}
                      >
                        {autoStartShowAll
                          ? t.settings.autoStartHideMoreApps
                          : `${t.settings.autoStartMoreApps} (${autoStartCandidates.length})`}
                      </button>
                    )}

                    {selectedCount === 0 && !settings.autoStartResumeMedia && (
                      <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                        {t.settings.autoStartEmptyHint}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Return to Sync Launcher Toggle & Delay */}
              <div
                className="flex flex-col gap-2.5 pt-3 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div className="sync-switch-row flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                      {t.settings.autoStartReturnTitle}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.autoStartReturnDesc}
                    </div>
                  </div>
                  <OnOffSwitch
                    isOn={settings.autoStartReturnToLauncher}
                    onToggle={() =>
                      updateSettings({
                        autoStartReturnToLauncher: !settings.autoStartReturnToLauncher,
                      })
                    }
                    label={t.settings.autoStartReturnTitle}
                  />
                </div>

                {settings.autoStartReturnToLauncher && (
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
                      {t.settings.autoStartDelayLabel}
                    </span>
                    <div className="sync-choice flex items-center gap-1.5">
                      {[2, 3, 4, 6, 8].map((sec) => {
                        const active = settings.autoStartReturnDelaySec === sec;
                        return (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => updateSettings({ autoStartReturnDelaySec: sec })}
                            className="sync-press px-2.5 min-h-[34px] rounded-lg border text-xs font-bold font-mono-tabular"
                            style={{
                              backgroundColor: active
                                ? 'var(--sync-accent)'
                                : 'var(--sync-surface)',
                              borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                              color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                            }}
                          >
                            {sec}s
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Resume Media Playback Toggle */}
              <div
                className="sync-switch-row flex items-center justify-between gap-3 pt-3 border-t"
                style={{ borderColor: 'var(--sync-border)' }}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.autoStartResumeMediaTitle}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.autoStartResumeMediaDesc}
                  </div>
                </div>
                <OnOffSwitch
                  isOn={settings.autoStartResumeMedia}
                  onToggle={() =>
                    updateSettings({
                      autoStartResumeMedia: !settings.autoStartResumeMedia,
                    })
                  }
                  label={t.settings.autoStartResumeMediaTitle}
                />
              </div>

              {/* Manual Test Trigger */}
              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  disabled={
                    settings.autoStartPackages.length === 0 && !settings.autoStartResumeMedia
                  }
                  onClick={() => {
                    runAutoStartNow();
                    setAutoStartTestToast(true);
                    window.setTimeout(() => setAutoStartTestToast(false), 2500);
                  }}
                  className={`sync-press flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-lg border text-xs font-semibold whitespace-nowrap ${
                    settings.autoStartPackages.length === 0 && !settings.autoStartResumeMedia
                      ? 'opacity-50 cursor-not-allowed'
                      : ''
                  }`}
                  style={{
                    backgroundColor: autoStartTestToast
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface)',
                    borderColor: autoStartTestToast
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border)',
                    color: autoStartTestToast ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  <Play className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {autoStartTestToast
                      ? t.settings.autoStartTestSent
                      : t.settings.autoStartTestBtn}
                  </span>
                </button>
              </div>
            </div>

            {/* Map Provider Selector (only when this build can show Google Maps) */}
            {GOOGLE_MAPS_API_KEY && (
            <div
              className="p-4 rounded-xl border flex flex-col gap-3"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.mapProviderTitle}
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.mapProviderDesc}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      id: 'osm' as MapProvider,
                      label: t.settings.mapProviderOsm,
                      desc: t.settings.mapProviderOsmDesc,
                    },
                    {
                      id: 'google' as MapProvider,
                      label: t.settings.mapProviderGoogle,
                      desc: t.settings.mapProviderGoogleDesc,
                    },
                  ]
                ).map(({ id, label, desc }) => {
                  const active = settings.mapProvider === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => updateSettings({ mapProvider: id })}
                      className="sync-press flex flex-col items-start text-left px-3.5 py-3 rounded-xl border transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--sync-accent-soft)'
                          : 'var(--sync-surface)',
                        borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                      }}
                    >
                      <span
                        className="text-sm font-bold"
                        style={{ color: active ? 'var(--sync-accent)' : 'var(--sync-ink)' }}
                      >
                        {label}
                      </span>
                      <span
                        className="text-xs mt-0.5 leading-snug"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            <div className="sync-switch-row flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.native1TapCalling}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {isAndroidApk
                    ? phonePermissions.callPhone
                      ? t.settings.callPhoneGranted
                      : t.settings.callPhonePrompt
                    : t.settings.callPhoneWebDesc}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {isAndroidApk && !phonePermissions.callPhone && (
                  <button
                    type="button"
                    onClick={requestAndroidPhonePermissions}
                    className="sync-press px-3.5 min-h-[44px] rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--sync-accent)' }}
                  >
                    {t.settings.allow1TapCall}
                  </button>
                )}
                <OnOffSwitch
                  isOn={settings.nativeDialerHandoff}
                  onToggle={() =>
                    updateSettings({ nativeDialerHandoff: !settings.nativeDialerHandoff })
                  }
                  label={t.settings.native1TapCalling}
                />
              </div>
            </div>

            {isAndroidApk && (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.headUnitSimSignal}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {cellularStatus.hasSim
                      ? `${cellularStatus.carrier || 'SIM'} ${cellularStatus.networkType} · ${cellularStatus.level}/4 ${t.settings.simBars}`
                      : phonePermissions.phoneState
                        ? t.settings.noSimDetected
                        : t.settings.grantPhoneState}
                  </div>
                </div>
                {!phonePermissions.phoneState && (
                  <button
                    type="button"
                    onClick={requestAndroidPhonePermissions}
                    className="sync-press px-3.5 min-h-[44px] rounded-lg text-xs font-semibold text-white whitespace-nowrap"
                    style={{ backgroundColor: 'var(--sync-accent)' }}
                  >
                    {t.common.allowAccess}
                  </button>
                )}
              </div>
            )}

            <div
              className="p-4 rounded-xl border flex flex-col gap-2.5"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                {t.settings.savedPlacesTitle}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    {
                      slot: 'home' as const,
                      label: t.nav.homePlace,
                      place: settings.savedPlaces.home,
                      Icon: Home,
                    },
                    {
                      slot: 'work' as const,
                      label: t.nav.workPlace,
                      place: settings.savedPlaces.work,
                      Icon: Briefcase,
                    },
                  ]
                ).map(({ slot, label, place, Icon }) => (
                  <div
                    key={slot}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border"
                    style={{
                      backgroundColor: 'var(--sync-surface)',
                      borderColor: 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--sync-accent)' }} />
                      <div className="min-w-0">
                        <div className="text-xs font-bold" style={{ color: 'var(--sync-ink)' }}>
                          {label}
                        </div>
                        <div
                          className="text-xs truncate"
                          style={{ color: 'var(--sync-ink-muted)' }}
                        >
                          {place ? place.name : t.settings.notSet}
                        </div>
                      </div>
                    </div>
                    {place && (
                      <button
                        type="button"
                        onClick={() => saveQuickPlace(slot, null)}
                        className="sync-press px-2.5 min-h-[32px] rounded-md border text-xs font-semibold shrink-0"
                        style={{
                          backgroundColor: 'var(--sync-surface-subtle)',
                          borderColor: 'var(--sync-border)',
                          color: 'var(--sync-ink-muted)',
                        }}
                      >
                        {t.settings.clear}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <RecentPlacesCard />

            <div
              className="p-4 rounded-xl border flex flex-col gap-2"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div className="text-sm font-bold" style={{ color: 'var(--sync-ink)' }}>
                {t.settings.canBusTitle}
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                <span>{t.settings.canVolUp}</span>
                <span>{t.settings.canVolDown}</span>
                <span>{t.settings.canTapClock}</span>
                <span>{t.settings.canProtocol}</span>
              </div>
            </div>

            <div
              className="p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.diagTitle}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.diagDesc}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSection('diagnostics')}
                className="sync-press flex items-center justify-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap shrink-0"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Activity className="w-4 h-4" />
                <span>{t.settings.diagOpenBtn}</span>
              </button>
            </div>

            <div
              className="flex items-center justify-between pt-4 border-t"
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.masterReset}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.masterResetDesc}
                </div>
              </div>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="sync-press px-3.5 min-h-[44px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: 'var(--sync-border)',
                      color: 'var(--sync-ink)',
                    }}
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAllDefaults();
                      setConfirmReset(false);
                    }}
                    className="sync-press px-4 min-h-[44px] rounded-lg text-xs font-semibold text-white"
                    style={{ backgroundColor: 'var(--sync-danger)' }}
                  >
                    {t.settings.confirmReset}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-danger)',
                    color: 'var(--sync-danger)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.settings.resetDefaults}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {section === 'diagnostics' && <DiagnosticsPanel />}
      </section>
    </div>
  );
};
