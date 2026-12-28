import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Check, Copy, Pin, PinOff, Plus, RefreshCw, Share2, Trash2 } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { describeLauncherScreen, formatDiagnosticReport } from '../lib/diagnosticReport';
import { OnOffSwitch } from './OnOffSwitch';
import { ReportSection, useReportCopy } from './ReportSection';
import {
  addNativeDiagnosticAction,
  clearNativeDiagnosticLog,
  getNativeDiagnosticLog,
  getNativeDiagnosticsState,
  getNativeScreenshotCount,
  NativeDiagnosticsState,
  scanNativeVehicleDiagnostics,
  setNativeDiagnosticSnifferActive,
  shareReport,
} from '../utils/androidBridge';

const readErrorLog = () => window.Sync3Android?.getErrorLog?.() ?? '';

export const DiagnosticsPanel: React.FC = () => {
  const { isAndroidApk, settings, effectiveUiScalePercent, toggleDockTabVisible, updateSettings, t } = useLauncher();

  const [diagState, setDiagState] = useState<NativeDiagnosticsState>({
    active: false,
    watchedActionCount: 0,
    customActions: [],
    events: [],
    eventCount: 0,
  });
  const [diagScanReport, setDiagScanReport] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const mountedRef = useRef(true);
  const [diagCustomAction, setDiagCustomAction] = useState<string>('');
  const [errorLog, setErrorLog] = useState(readErrorLog);
  const { copied, copy } = useReportCopy();
  const [screenshotCount, setScreenshotCount] = useState(getNativeScreenshotCount);

  useEffect(() => {
    const update = () => setScreenshotCount(getNativeScreenshotCount());
    window.addEventListener('sync3-android-screenshot', update);
    return () => window.removeEventListener('sync3-android-screenshot', update);
  }, []);

  const [carAppShare, setCarAppShare] = useState<'idle' | 'preparing' | 'failed'>('idle');
  useEffect(() => {
    const onShared = (e: Event) => setCarAppShare((e as CustomEvent<boolean>).detail ? 'idle' : 'failed');
    window.addEventListener('sync3-android-car-app-shared', onShared);
    return () => window.removeEventListener('sync3-android-car-app-shared', onShared);
  }, []);

  const isPinnedToDock = settings.visibleDockTabs.diagnostics !== false;

  const refreshDiagnosticsState = useCallback(() => {
    if (!isAndroidApk) return;
    setDiagState(getNativeDiagnosticsState());
  }, [isAndroidApk]);

  const runDiagnosticsScan = useCallback(async () => {
    if (!isAndroidApk) {
      setDiagScanReport(t.settings.diagBrowserNotice);
      return;
    }
    setScanning(true);
    const report = await scanNativeVehicleDiagnostics();
    if (!mountedRef.current) return;
    setScanning(false);
    setDiagScanReport(report || '(empty scan)');
    setDiagState(getNativeDiagnosticsState());
  }, [isAndroidApk, t.settings.diagBrowserNotice]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    refreshDiagnosticsState();
    void runDiagnosticsScan();
    if (!isAndroidApk) return;
    const onDiagUpdate = () => refreshDiagnosticsState();
    window.addEventListener('sync3-android-diag-updated', onDiagUpdate);
    const pollId = window.setInterval(refreshDiagnosticsState, 2000);
    return () => {
      window.removeEventListener('sync3-android-diag-updated', onDiagUpdate);
      window.clearInterval(pollId);
    };
  }, [isAndroidApk, refreshDiagnosticsState, runDiagnosticsScan]);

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

  const eventsText = diagState.events.join('\n');

  const buildFullReport = async () => {
    const scanReport = scanning ? await scanNativeVehicleDiagnostics() : diagScanReport;
    const latestErrors = readErrorLog();
    setErrorLog(latestErrors);
    return formatDiagnosticReport([
      ['LAUNCHER SCREEN', describeLauncherScreen(effectiveUiScalePercent, settings)],
      ['ERROR LOG', latestErrors],
      ['LIVE CAPTURED EVENTS', getNativeDiagnosticLog()],
      ['SYSTEM SCAN', scanReport],
    ]);
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-4">
      <div className="text-xs leading-relaxed" style={{ color: 'var(--sync-ink-muted)' }}>
        {isAndroidApk ? t.settings.diagHint : t.settings.diagBrowserNotice}
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void runDiagnosticsScan()}
          disabled={scanning}
          className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap disabled:opacity-70"
          style={{ backgroundColor: 'var(--sync-accent)' }}
        >
          <RefreshCw className={`w-4 h-4 ${scanning ? 'animate-spin' : ''}`} />
          <span>{scanning ? t.settings.diagScanning : t.settings.diagScanBtn}</span>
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
            color: diagState.active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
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
          onClick={() => void buildFullReport().then(copy)}
          className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
          style={{
            backgroundColor: copied
              ? 'var(--sync-success)'
              : 'var(--sync-surface-subtle)',
            borderColor: copied ? 'var(--sync-success)' : 'var(--sync-border)',
            color: copied ? 'var(--sync-on-color)' : 'var(--sync-ink)',
          }}
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          <span>{copied ? t.settings.diagCopied : t.settings.diagCopyAll}</span>
        </button>

        <button
          type="button"
          onClick={() => void buildFullReport().then((text) => shareReport('report', text))}
          className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
          style={{
            backgroundColor: 'var(--sync-surface-subtle)',
            borderColor: 'var(--sync-border)',
            color: 'var(--sync-ink)',
          }}
        >
          <Share2 className="w-4 h-4" />
          <span>{t.settings.diagShareAll}</span>
        </button>

        {/* Only on head units that have this app */}
        {diagScanReport.includes('APK: com.qf.vehicle') && (
          <button
            type="button"
            disabled={carAppShare === 'preparing'}
            onClick={() => {
              setCarAppShare('preparing');
              window.Sync3Android?.shareCarApp?.();
            }}
            className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap disabled:opacity-70"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-ink)',
            }}
          >
            <Share2 className="w-4 h-4" />
            <span>
              {carAppShare === 'preparing'
                ? t.settings.diagCarAppPreparing
                : carAppShare === 'failed'
                  ? t.settings.diagCarAppFailed
                  : t.settings.diagCarAppShare}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleDockTabVisible('diagnostics')}
          className="sync-press flex items-center gap-2 px-3.5 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
          style={{
            backgroundColor: isPinnedToDock
              ? 'var(--sync-accent)'
              : 'var(--sync-surface-subtle)',
            borderColor: isPinnedToDock ? 'var(--sync-accent)' : 'var(--sync-border)',
            color: isPinnedToDock ? 'var(--sync-on-color)' : 'var(--sync-ink)',
          }}
        >
          {isPinnedToDock ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
          <span>{isPinnedToDock ? t.settings.diagUnpinDock : t.settings.diagPinDock}</span>
        </button>
      </div>

      {isAndroidApk && screenshotCount >= 0 && (
        <div className="flex flex-col gap-2 py-3 border-y" style={{ borderColor: 'var(--sync-border)' }}>
          <div className="sync-switch-row flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-base font-bold" style={{ color: 'var(--sync-ink)' }}>
                {t.settings.screenshotTitle}
              </div>
              <div className="text-xs" style={{ color: 'var(--sync-ink-muted)' }}>
                {t.settings.screenshotDesc}
              </div>
            </div>
            <OnOffSwitch
              isOn={settings.screenshotButton}
              label={t.settings.screenshotTitle}
              onToggle={() => updateSettings({ screenshotButton: !settings.screenshotButton })}
            />
          </div>
          {screenshotCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => window.Sync3Android?.shareScreenshots?.()}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg text-sm font-semibold text-white whitespace-nowrap"
                style={{ backgroundColor: 'var(--sync-accent)' }}
              >
                <Share2 className="w-4 h-4" />
                <span>
                  {t.settings.screenshotShare} ({screenshotCount})
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.Sync3Android?.clearScreenshots?.();
                  setScreenshotCount(getNativeScreenshotCount());
                }}
                className="sync-press flex items-center gap-2 px-4 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--sync-surface-subtle)',
                  borderColor: 'var(--sync-border)',
                  color: 'var(--sync-ink)',
                }}
              >
                <Trash2 className="w-4 h-4" />
                <span>{t.settings.screenshotClear}</span>
              </button>
            </div>
          )}
        </div>
      )}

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

      {isAndroidApk && (
        <ReportSection
          title={t.system.errorLogTitle}
          text={errorLog}
          emptyText={t.system.errorLogEmpty}
          shareName="errors"
          onRefresh={() => setErrorLog(readErrorLog())}
          onClear={() => {
            window.Sync3Android?.clearErrorLog?.();
            setErrorLog('');
          }}
        />
      )}

      <ReportSection
        title={`${t.settings.diagLiveEventsTitle} (${diagState.eventCount})`}
        text={eventsText}
        getFullText={getNativeDiagnosticLog}
        emptyText={t.settings.diagNoEventsYet}
        shareName="events"
        onClear={handleClearDiagLog}
        highlighted={diagState.active}
      />

      <ReportSection
        title={t.settings.diagSystemScanTitle}
        text={diagScanReport}
        emptyText={t.settings.diagScanning}
        shareName="scan"
        onRefresh={() => void runDiagnosticsScan()}
      />
    </div>
  );
};
