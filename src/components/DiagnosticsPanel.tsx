import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Check, Copy, Pin, PinOff, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { ErrorLogPanel } from './ErrorLogPanel';
import {
  addNativeDiagnosticAction,
  clearNativeDiagnosticLog,
  copyNativeClipboardText,
  getNativeDiagnosticsState,
  NativeDiagnosticsState,
  scanNativeVehicleDiagnostics,
  setNativeDiagnosticSnifferActive,
} from '../utils/androidBridge';

export const DiagnosticsPanel: React.FC = () => {
  const { isAndroidApk, settings, toggleDockTabVisible, t } = useLauncher();

  const [diagState, setDiagState] = useState<NativeDiagnosticsState>({
    active: false,
    watchedActionCount: 0,
    customActions: [],
    events: [],
  });
  const [diagScanReport, setDiagScanReport] = useState<string>('');
  const [diagCustomAction, setDiagCustomAction] = useState<string>('');
  const [diagCopied, setDiagCopied] = useState<boolean>(false);

  const isPinnedToDock = settings.visibleDockTabs.diagnostics !== false;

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
    refreshDiagnosticsState();
    runDiagnosticsScan();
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

  return (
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
          onClick={() => toggleDockTabVisible('diagnostics')}
          className="sync-press flex items-center gap-2 px-3.5 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap"
          style={{
            backgroundColor: isPinnedToDock
              ? 'var(--sync-accent)'
              : 'var(--sync-surface-subtle)',
            borderColor: isPinnedToDock ? 'var(--sync-accent)' : 'var(--sync-border)',
            color: isPinnedToDock ? '#ffffff' : 'var(--sync-ink)',
          }}
        >
          {isPinnedToDock ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
          <span>{isPinnedToDock ? t.settings.diagUnpinDock : t.settings.diagPinDock}</span>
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

      <ErrorLogPanel />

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
  );
};
