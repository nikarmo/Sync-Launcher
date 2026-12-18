import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bluetooth,
  Briefcase,
  Camera,
  Check,
  Clock,
  Copy,
  Globe,
  Home,
  Lock,
  Moon,
  Music2,
  Palette,
  Plus,
  Radio,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Usb,
  Volume2,
  Wifi,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import {
  AppLanguage,
  AudioSource,
  BootLogo,
  BrightnessMode,
  IconStyle,
  MapProvider,
  SkinVariant,
  SpeedLimitMode,
  TabId,
  ThemeMode,
  UiScaleOption,
} from '../types/launcher';
import { AUDIO_SOURCE_ORDER, DOCK_TAB_ORDER } from '../data/defaults';
import { SyncTabIcon } from '../components/SyncIcons';
import {
  addNativeDiagnosticAction,
  clearNativeDiagnosticLog,
  copyNativeClipboardText,
  getNativeDiagnosticsState,
  NativeDiagnosticsState,
  scanNativeVehicleDiagnostics,
  setNativeDiagnosticSnifferActive,
} from '../utils/androidBridge';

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
    toggleDockTabVisible,
    resetAllDefaults,
    setCalmScreen,
    setReverseCamOpen,
    setActiveTab,
    devices,
    connectDevice,
    sound,
    updateSound,
    toggleAudioSourceEnabled,
    isAndroidApk,
    phonePermissions,
    cellularStatus,
    openAndroidMediaAccessSettings,
    requestAndroidPhonePermissions,
    weather,
    saveQuickPlace,
    lang,
    t,
  } = useLauncher();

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
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [scaleDraft, setScaleDraft] = useState<string | null>(null);
  const [diagState, setDiagState] = useState<NativeDiagnosticsState>({
    active: false,
    watchedActionCount: 0,
    customActions: [],
    events: [],
  });
  const [diagScanReport, setDiagScanReport] = useState<string>('');
  const [diagCustomAction, setDiagCustomAction] = useState<string>('');
  const [diagCopied, setDiagCopied] = useState<boolean>(false);

  const refreshDiagnosticsState = useCallback(() => {
    if (!isAndroidApk) return;
    setDiagState(getNativeDiagnosticsState());
  }, [isAndroidApk]);

  const runDiagnosticsScan = useCallback(() => {
    if (!isAndroidApk) {
      setDiagScanReport(t.settings.diagBrowserNotice);
      return;
    }
    const report = scanNativeVehicleDiagnostics();
    setDiagScanReport(report || '(empty scan)');
    setDiagState(getNativeDiagnosticsState());
  }, [isAndroidApk, t.settings.diagBrowserNotice]);

  useEffect(() => {
    if (section !== 'diagnostics') return;
    refreshDiagnosticsState();
    if (!diagScanReport) {
      runDiagnosticsScan();
    }
    if (!isAndroidApk) return;
    const onDiagUpdate = () => refreshDiagnosticsState();
    window.addEventListener('sync3-android-diag-updated', onDiagUpdate);
    const pollId = window.setInterval(refreshDiagnosticsState, 2000);
    return () => {
      window.removeEventListener('sync3-android-diag-updated', onDiagUpdate);
      window.clearInterval(pollId);
    };
  }, [section, isAndroidApk, refreshDiagnosticsState, runDiagnosticsScan, diagScanReport]);

  const handleToggleDiagSniffer = () => {
    if (!isAndroidApk) return;
    setNativeDiagnosticSnifferActive(!diagState.active);
    refreshDiagnosticsState();
  };

  const handleAddCustomDiagAction = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = diagCustomAction.trim();
    if (!trimmed || !isAndroidApk) return;
    addNativeDiagnosticAction(trimmed);
    setDiagCustomAction('');
    refreshDiagnosticsState();
  };

  const handleClearDiagLog = () => {
    if (!isAndroidApk) return;
    clearNativeDiagnosticLog();
    refreshDiagnosticsState();
  };

  const handleCopyDiagReport = async () => {
    const parts: string[] = [];
    if (diagState.events.length > 0) {
      parts.push('=== LIVE CAPTURED EVENTS ===');
      parts.push(diagState.events.join('\n'));
      parts.push('');
    }
    if (diagScanReport) {
      parts.push(diagScanReport);
    }
    const fullText = parts.join('\n').trim();
    if (!fullText) return;
    const ok = await copyNativeClipboardText(fullText);
    if (ok) {
      setDiagCopied(true);
      window.setTimeout(() => setDiagCopied(false), 2500);
    }
  };

  const tiles: Array<{
    id: Exclude<SettingsSection, null | 'diagnostics'>;
    title: string;
    subtitle: string;
    Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }> = [
    {
      id: 'display',
      title: t.settings.tiles.display,
      subtitle: `${t.settings.themeModes[settings.themeMode]} · ${effectiveBrightness}%${settings.brightnessMode === 'auto' ? ' (Auto)' : ''}`,
      Icon: Sun,
    },
    {
      id: 'appearance',
      title: t.settings.tiles.appearance,
      subtitle: t.settings.skins[settings.skin].label,
      Icon: Palette,
    },
    {
      id: 'clock',
      title: t.settings.tiles.clock,
      subtitle: `${lang === 'pl' ? 'Polski' : 'English'} · ${settings.clock24h ? '24h' : '12h'} · ${settings.units === 'metric' ? 'km/h & °C' : 'mph & °F'}`,
      Icon: Clock,
    },
    {
      id: 'audio',
      title: t.settings.tiles.audio,
      subtitle: `${AUDIO_SOURCE_ORDER.filter((src) => settings.enabledAudioSources[src] !== false).length}/${AUDIO_SOURCE_ORDER.length} ${t.settings.audioSourcesShort} · ${t.settings.beepShort}: ${settings.touchBeep ? t.common.on : t.common.off}`,
      Icon: Volume2,
    },
    {
      id: 'connectivity',
      title: t.settings.tiles.connectivity,
      subtitle: settings.wifiConnected ? settings.wifiSsid : t.settings.wifiOff,
      Icon: Wifi,
    },
    {
      id: 'vehicle',
      title: t.settings.tiles.vehicle,
      subtitle: t.settings.vehicleSubtitle,
      Icon: Camera,
    },
  ];

  if (!section) {
    return (
      <div className="h-full w-full p-2.5 sm:p-3 overflow-y-auto">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 h-full">
          {tiles.map(({ id, title, subtitle, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className="sync-panel sync-press rounded-xl p-3.5 sm:p-4 flex flex-col items-center justify-center gap-3 text-center min-h-[8rem]"
            >
              <div
                className="flex items-center justify-center"
                style={{ color: isDark ? 'var(--sync-ink)' : 'var(--sync-accent)' }}
              >
                <Icon className="w-11 h-11" strokeWidth={1.6} />
              </div>
              <div>
                <div
                  className="font-display text-sm sm:text-base font-bold"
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
    <div className="h-full w-full p-3 sm:p-4 flex flex-col gap-3 overflow-hidden">
      <div className="flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSection(section === 'diagnostics' ? 'vehicle' : null);
            setConfirmReset(false);
          }}
          className="sync-press flex items-center gap-2 px-4 min-h-[2.75rem] rounded-xl border text-sm font-semibold"
          style={{
            backgroundColor: 'var(--sync-surface)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{section === 'diagnostics' ? t.settings.tiles.vehicle : t.settings.title}</span>
        </button>
        <h2 className="font-display text-lg font-bold" style={{ color: 'var(--sync-ink)' }}>
          {section === 'diagnostics'
            ? t.settings.diagTitle
            : tiles.find((tile) => tile.id === section)?.title}
        </h2>
        <div className="w-24 hidden sm:block" />
      </div>

      <section className="sync-panel flex-1 rounded-xl p-4 sm:p-6 overflow-y-auto">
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
                    className="text-[11px] font-mono-tabular font-semibold mt-1"
                    style={{ color: 'var(--sync-accent)' }}
                  >
                    {t.settings.autoTwilightPrefix}: {t.common.sunrise}{' '}
                    {formatTwilightTime(weather.sunriseIso)} · {t.common.sunset}{' '}
                    {formatTwilightTime(weather.sunsetIso)}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['day', 'night', 'auto'] as ThemeMode[]).map((mode) => (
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
                      color: settings.themeMode === mode ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {t.settings.themeModes[mode]}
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
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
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
                        color: active ? '#ffffff' : 'var(--sync-ink)',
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
                  className="flex-1 min-w-0 accent-[#105dab]"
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
                      className="px-2 py-0.5 rounded-md text-[11px] font-mono-tabular font-bold"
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
                    {t.settings.brightnessModeDesc}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5 shrink-0">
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
                        color: settings.brightnessMode === id ? '#ffffff' : 'var(--sync-ink)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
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
                        <div className="text-[11px] sm:text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                          {ctrl === 'app'
                            ? t.settings.brightnessControllerAppDesc
                            : t.settings.brightnessControllerSystemDesc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {settings.brightnessMode === 'auto' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className="p-3 rounded-xl border flex flex-col gap-2"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: !isDark ? 'var(--sync-accent)' : 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-bold flex items-center gap-1.5"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        <Sun className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                        <span>{t.settings.dayBrightness}</span>
                        {!isDark && (
                          <span
                            className="text-[10px] font-semibold"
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
                      className="w-full accent-[#105dab]"
                    />
                  </div>

                  <div
                    className="p-3 rounded-xl border flex flex-col gap-2"
                    style={{
                      backgroundColor: 'var(--sync-surface-subtle)',
                      borderColor: isDark ? 'var(--sync-accent)' : 'var(--sync-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-bold flex items-center gap-1.5"
                        style={{ color: 'var(--sync-ink)' }}
                      >
                        <Moon className="w-3.5 h-3.5" style={{ color: 'var(--sync-accent)' }} />
                        <span>{t.settings.nightBrightness}</span>
                        {isDark && (
                          <span
                            className="text-[10px] font-semibold"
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
                      className="w-full accent-[#105dab]"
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
                    className="w-full accent-[#105dab]"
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
                      color: systemBrightness?.canWriteSettings ? 'var(--sync-ink)' : '#ffffff',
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
                  color: settings.preview1024x600 ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.preview1024x600 ? t.settings.frameBox : t.settings.fullScreen}
              </button>
            </div>

            <div
              className="flex items-center justify-between gap-3 pt-3 border-t"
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
              <button
                type="button"
                onClick={() =>
                  updateSettings({ adaptiveTempLine: !settings.adaptiveTempLine })
                }
                className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.adaptiveTempLine
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.adaptiveTempLine
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.adaptiveTempLine ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.adaptiveTempLine ? t.common.enabled : t.common.disabled}
              </button>
            </div>

            <div
              className="flex items-center justify-between gap-3 pt-3 border-t"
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
              <button
                type="button"
                onClick={() =>
                  updateSettings({ showClimateTemps: !settings.showClimateTemps })
                }
                className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.showClimateTemps
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.showClimateTemps
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.showClimateTemps ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.showClimateTemps ? t.common.enabled : t.common.disabled}
              </button>
            </div>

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
              <div className="grid grid-cols-3 gap-1.5 shrink-0">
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
                      color: settings.speedLimitMode === id ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                  ]
                ).map((opt) => {
                  const active = settings.iconStyle === opt.id;
                  const previewTabs: TabId[] = [
                    'audio',
                    'climate',
                    'phone',
                    'nav',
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
                        <div className="text-[11px] leading-snug mt-0.5" style={{ color: 'var(--sync-ink-muted)' }}>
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
                            name={tabName}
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
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                    {t.settings.dockSlideTitle}
                  </div>
                  <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.dockSlideDesc}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({ dockSlideAnimation: !settings.dockSlideAnimation })
                  }
                  className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                  style={{
                    backgroundColor: settings.dockSlideAnimation
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface-subtle)',
                    borderColor: settings.dockSlideAnimation
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border)',
                    color: settings.dockSlideAnimation ? '#ffffff' : 'var(--sync-ink)',
                  }}
                >
                  {settings.dockSlideAnimation ? t.common.enabled : t.common.disabled}
                </button>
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
                            color: active ? '#ffffff' : 'var(--sync-ink)',
                          }}
                        >
                          <span className="text-xs font-bold leading-tight whitespace-nowrap">
                            {preset.label}
                          </span>
                          <span
                            className="text-[11px] tabular-nums leading-tight mt-0.5"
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
                      className="text-[11px] font-semibold tabular-nums shrink-0"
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
                      className="text-[11px] font-semibold tabular-nums shrink-0"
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
              const visibleDockCount = DOCK_TAB_ORDER.filter(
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
                      {visibleDockCount}/{DOCK_TAB_ORDER.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {DOCK_TAB_ORDER.map((tabId) => {
                      const isLocked = tabId === 'settings';
                      const enabled = isLocked || settings.visibleDockTabs[tabId] !== false;
                      const cannotHide = isLocked || (enabled && visibleDockCount <= 2);
                      return (
                        <div
                          key={tabId}
                          className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border"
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
                                name={tabId}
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
                              {t.dock[tabId]}
                            </span>
                          </div>
                          {isLocked ? (
                            <span
                              className="inline-flex items-center justify-center gap-1 w-[116px] shrink-0 px-3 min-h-[40px] rounded-lg border text-xs font-semibold opacity-70"
                              style={{
                                backgroundColor: 'var(--sync-surface)',
                                borderColor: 'var(--sync-border)',
                                color: 'var(--sync-ink-muted)',
                              }}
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>{t.common.enabled}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={cannotHide}
                              onClick={() => toggleDockTabVisible(tabId)}
                              className={`sync-press w-[116px] shrink-0 px-3 min-h-[40px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap text-center ${
                                cannotHide ? 'opacity-60 cursor-not-allowed' : ''
                              }`}
                              style={{
                                backgroundColor: enabled
                                  ? 'var(--sync-accent)'
                                  : 'var(--sync-surface)',
                                borderColor: enabled ? 'var(--sync-accent)' : 'var(--sync-border)',
                                color: enabled ? '#ffffff' : 'var(--sync-ink)',
                              }}
                            >
                              {enabled ? t.common.enabled : t.common.disabled}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-xs font-medium" style={{ color: 'var(--sync-ink-muted)' }}>
                    {t.settings.dockTabsLockedHint}
                  </div>
                </div>
              );
            })()}

            {/* Home Screen Right Column: Audio & Apps Only Mode */}
            <div
              className="flex items-center justify-between gap-3 pt-4 border-t"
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
              <button
                type="button"
                onClick={() =>
                  updateSettings({ homeHidePhoneCard: !settings.homeHidePhoneCard })
                }
                className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.homeHidePhoneCard
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.homeHidePhoneCard
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.homeHidePhoneCard ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.homeHidePhoneCard ? t.common.enabled : t.common.disabled}
              </button>
            </div>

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
                        color: settings.bootLogo === logo ? '#ffffff' : 'var(--sync-ink)',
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
            <div className="flex items-center justify-between gap-3">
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
                      color: lang === id ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-3 pt-4 border-t"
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
                      color: settings.clock24h === is24 ? '#ffffff' : 'var(--sync-ink)',
                    }}
                  >
                    {is24 ? t.settings.hour24 : t.settings.hour12}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="flex items-center justify-between gap-3 pt-4 border-t"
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
                      color: settings.units === id ? '#ffffff' : 'var(--sync-ink)',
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
            {/* Enable / Disable Audio & Music Sources */}
            {(() => {
              const sourceMeta: Record<
                AudioSource,
                { label: string; Icon: React.FC<{ className?: string; style?: React.CSSProperties }> }
              > = {
                fm: { label: 'FM', Icon: Radio },
                am: { label: 'AM', Icon: Radio },
                netradio: { label: t.audio.netRadioSource, Icon: Globe },
                spotify: { label: 'Spotify', Icon: Music2 },
                bluetooth: { label: 'Bluetooth', Icon: Bluetooth },
                usb: { label: 'USB', Icon: Usb },
              };
              const enabledCount = AUDIO_SOURCE_ORDER.filter(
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
                      {enabledCount}/{AUDIO_SOURCE_ORDER.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {AUDIO_SOURCE_ORDER.map((srcId) => {
                      const { label, Icon } = sourceMeta[srcId];
                      const enabled = settings.enabledAudioSources[srcId] !== false;
                      const isLastEnabled = enabled && enabledCount <= 1;
                      return (
                        <div
                          key={srcId}
                          className="flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border"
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
                          <button
                            type="button"
                            disabled={isLastEnabled}
                            onClick={() => toggleAudioSourceEnabled(srcId)}
                            title={isLastEnabled ? t.settings.audioSourcesMinHint : undefined}
                            className={`sync-press w-[116px] shrink-0 px-3 min-h-[42px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap text-center ${
                              isLastEnabled ? 'opacity-60 cursor-not-allowed' : ''
                            }`}
                            style={{
                              backgroundColor: enabled
                                ? 'var(--sync-accent)'
                                : 'var(--sync-surface)',
                              borderColor: enabled ? 'var(--sync-accent)' : 'var(--sync-border)',
                              color: enabled ? '#ffffff' : 'var(--sync-ink)',
                            }}
                          >
                            {enabled ? t.common.enabled : t.common.disabled}
                          </button>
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
              className="flex items-center justify-between gap-3 pt-4 border-t"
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
              <button
                type="button"
                onClick={() =>
                  updateSettings({ autoResumeNetRadio: !settings.autoResumeNetRadio })
                }
                className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.autoResumeNetRadio
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.autoResumeNetRadio
                    ? 'var(--sync-accent)'
                    : 'var(--sync-border)',
                  color: settings.autoResumeNetRadio ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.autoResumeNetRadio ? t.common.enabled : t.common.disabled}
              </button>
            </div>

            <div
              className="flex items-center justify-between gap-3 pt-4 border-t"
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
              <button
                type="button"
                onClick={() => updateSettings({ touchBeep: !settings.touchBeep })}
                className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.touchBeep
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.touchBeep ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: settings.touchBeep ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.touchBeep ? t.common.enabled : t.common.disabled}
              </button>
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
              <div className="grid grid-cols-4 gap-1.5">
                {(['off', 'low', 'medium', 'high'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => updateSound({ speedComp: lvl })}
                    className="sync-press px-3 min-h-[44px] rounded-lg border text-xs font-semibold"
                    style={{
                      backgroundColor:
                        sound.speedComp === lvl
                          ? 'var(--sync-accent)'
                          : 'var(--sync-surface-subtle)',
                      borderColor:
                        sound.speedComp === lvl ? 'var(--sync-accent)' : 'var(--sync-border)',
                      color: sound.speedComp === lvl ? '#ffffff' : 'var(--sync-ink)',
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
            </div>

            {isAndroidApk && (
              <div
                className="flex items-center justify-between gap-3 pt-3 border-t"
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
                    color: phonePermissions.mediaListener ? 'var(--sync-ink)' : '#ffffff',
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
            <div className="flex items-center justify-between gap-3">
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
                className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                style={{
                  backgroundColor: settings.wifiConnected
                    ? 'var(--sync-accent)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: settings.wifiConnected ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: settings.wifiConnected ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {settings.wifiConnected ? t.settings.wifiOn : t.settings.wifiOff}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--sync-ink)' }}>
                <Bluetooth className="w-4 h-4" style={{ color: 'var(--sync-accent)' }} />
                <span>{t.settings.bluetoothDevices}</span>
              </div>
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-3.5 rounded-xl border"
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
                      {d.battery >= 0 ? ` · ${t.common.battery} ${d.battery}%` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => connectDevice(d.id)}
                    className="sync-press w-[112px] shrink-0 px-3 min-h-[42px] rounded-lg text-xs font-semibold text-white whitespace-nowrap text-center"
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

        {section === 'vehicle' && (
          <div className="max-w-2xl mx-auto flex flex-col gap-5">
            {/* Map Provider Selector (OpenStreetMap vs Google Maps) */}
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
                        className="text-[11px] mt-0.5 leading-snug"
                        style={{ color: 'var(--sync-ink-muted)' }}
                      >
                        {desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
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
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({ nativeDialerHandoff: !settings.nativeDialerHandoff })
                  }
                  className="sync-press w-[124px] shrink-0 px-3 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center"
                  style={{
                    backgroundColor: settings.nativeDialerHandoff
                      ? 'var(--sync-accent)'
                      : 'var(--sync-surface-subtle)',
                    borderColor: settings.nativeDialerHandoff
                      ? 'var(--sync-accent)'
                      : 'var(--sync-border)',
                    color: settings.nativeDialerHandoff ? '#ffffff' : 'var(--sync-ink)',
                  }}
                >
                  {settings.nativeDialerHandoff ? t.common.enabled : t.common.disabled}
                </button>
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

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                  {t.settings.reverseCameraFeed}
                </div>
                <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                  {t.settings.reverseCameraDesc}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReverseCamOpen(true)}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Camera className="w-4 h-4" />
                <span>{t.settings.testRearCamera}</span>
              </button>
            </div>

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
                          className="text-[11px] truncate"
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
                        className="sync-press px-2.5 min-h-[32px] rounded-md border text-[11px] font-semibold shrink-0"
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

        {section === 'diagnostics' && (
          <div className="max-w-4xl mx-auto flex flex-col gap-4">
            <div className="text-xs leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
              {isAndroidApk ? t.settings.diagHint : t.settings.diagBrowserNotice}
            </div>

            {/* Action Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={runDiagnosticsScan}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <RefreshCw className="w-4 h-4" />
                <span>{t.settings.diagScanBtn}</span>
              </button>

              <button
                type="button"
                disabled={!isAndroidApk}
                onClick={handleToggleDiagSniffer}
                className={`sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap ${
                  !isAndroidApk ? 'opacity-50 cursor-not-allowed' : ''
                }`}
                style={{
                  backgroundColor: diagState.active
                    ? 'var(--sync-danger)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: diagState.active ? 'var(--sync-danger)' : 'var(--sync-border)',
                  color: diagState.active ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                <Activity className="w-4 h-4" />
                <span>
                  {diagState.active ? t.settings.diagSnifferStop : t.settings.diagSnifferStart}
                  {diagState.watchedActionCount > 0 ? ` (${diagState.watchedActionCount})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={handleCopyDiagReport}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: diagCopied
                    ? 'var(--sync-success)'
                    : 'var(--sync-surface-subtle)',
                  borderColor: diagCopied ? 'var(--sync-success)' : 'var(--sync-border)',
                  color: diagCopied ? '#ffffff' : 'var(--sync-ink)',
                }}
              >
                {diagCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{diagCopied ? t.settings.diagCopied : t.settings.diagCopyAll}</span>
              </button>

              <button
                type="button"
                disabled={!isAndroidApk || diagState.events.length === 0}
                onClick={handleClearDiagLog}
                className={`sync-press flex items-center gap-1.5 px-3.5 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap ${
                  !isAndroidApk || diagState.events.length === 0
                    ? 'opacity-50 cursor-not-allowed'
                    : ''
                }`}
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink-muted)',
                }}
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.settings.diagClearLog}</span>
              </button>
            </div>

            {/* Optional Custom Intent Action Input */}
            {isAndroidApk && (
              <form onSubmit={handleAddCustomDiagAction} className="flex items-center gap-2">
                <input
                  type="text"
                  value={diagCustomAction}
                  onChange={(e) => setDiagCustomAction(e.target.value)}
                  placeholder={t.settings.diagCustomActionPlaceholder}
                  className="flex-1 min-h-[42px] px-3 rounded-lg border text-xs sm:text-sm font-mono outline-none"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                />
                <button
                  type="submit"
                  disabled={!diagCustomAction.trim()}
                  className="sync-press flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-lg border text-xs sm:text-sm font-semibold whitespace-nowrap disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--sync-surface-subtle)',
                    borderColor: 'var(--sync-border)',
                    color: 'var(--sync-ink)',
                  }}
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.settings.diagAddAction}</span>
                </button>
              </form>
            )}

            {/* Live Captured Events Panel */}
            <div
              className="rounded-xl border flex flex-col overflow-hidden"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: diagState.active ? 'var(--sync-accent)' : 'var(--sync-border)',
              }}
            >
              <div
                className="flex items-center justify-between px-3.5 py-2 border-b text-xs font-bold"
                style={{ borderColor: 'var(--sync-border)', color: 'var(--sync-ink)' }}
              >
                <span>
                  {t.settings.diagLiveEventsTitle} ({diagState.events.length})
                </span>
                {diagState.active && (
                  <span style={{ color: 'var(--sync-accent)' }}>LIVE</span>
                )}
              </div>
              <pre
                className="p-3 text-[11px] leading-relaxed font-mono overflow-auto max-h-[12rem] whitespace-pre-wrap break-all select-text"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                {diagState.events.length > 0
                  ? diagState.events.join('\n')
                  : t.settings.diagNoEventsYet}
              </pre>
            </div>

            {/* Full System Scan Report */}
            <div
              className="rounded-xl border flex flex-col overflow-hidden"
              style={{
                backgroundColor: 'var(--sync-surface-subtle)',
                borderColor: 'var(--sync-border)',
              }}
            >
              <div
                className="px-3.5 py-2 border-b text-xs font-bold"
                style={{ borderColor: 'var(--sync-border)', color: 'var(--sync-ink)' }}
              >
                {t.settings.diagSystemScanTitle}
              </div>
              <pre
                className="p-3 text-[11px] leading-relaxed font-mono overflow-auto max-h-[20rem] whitespace-pre-wrap break-all select-text"
                style={{ color: 'var(--sync-ink-muted)' }}
              >
                {diagScanReport || '...'}
              </pre>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
