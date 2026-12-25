import React, { useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { copyNativeClipboardText } from '../utils/androidBridge';

const readLog = () => window.Sync3Android?.getErrorLog?.() ?? '';

/** Crashes and errors saved on the head unit, newest at the bottom. */
export const ErrorLogPanel: React.FC = () => {
  const { isAndroidApk, t } = useLauncher();
  const [log, setLog] = useState(readLog);
  if (!isAndroidApk) return null;

  const actions = [
    { label: t.system.refresh, onClick: () => setLog(readLog()), needsLog: false },
    { label: t.system.copy, onClick: () => void copyNativeClipboardText(log), needsLog: true },
    { label: t.system.share, onClick: () => void window.Sync3Android?.shareErrorLog?.(), needsLog: true },
    {
      label: t.system.clear,
      onClick: () => {
        window.Sync3Android?.clearErrorLog?.();
        setLog('');
      },
      needsLog: true,
    },
  ];

  return (
    <div
      className="rounded-xl border flex flex-col overflow-hidden shrink-0"
      style={{ backgroundColor: 'var(--sync-surface-subtle)', borderColor: 'var(--sync-border)' }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 border-b"
        style={{ borderColor: 'var(--sync-border)' }}
      >
        <span className="text-xs font-bold" style={{ color: 'var(--sync-ink)' }}>
          {t.system.errorLogTitle}
        </span>
        <div className="flex items-center gap-1">
          {actions.map(({ label, onClick, needsLog }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              disabled={needsLog && !log}
              className="sync-press px-3 min-h-[40px] rounded-lg text-xs font-semibold disabled:opacity-40"
              style={{ color: 'var(--sync-accent)' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <pre
        className="p-3 text-[11px] leading-relaxed font-mono overflow-auto max-h-[14rem] whitespace-pre-wrap break-all select-text"
        style={{ color: 'var(--sync-ink-muted)' }}
      >
        {log || t.system.errorLogEmpty}
      </pre>
    </div>
  );
};
