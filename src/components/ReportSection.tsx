import React, { useState } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { copyNativeClipboardText, shareReport } from '../utils/androidBridge';

export function useReportCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    if (!text || !(await copyNativeClipboardText(text))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };
  return { copied, copy };
}

interface ReportSectionProps {
  title: string;
  /** Empty when there is nothing to copy or share yet */
  text: string;
  /** When the text on the screen is only a part of what should be copied and shared */
  getFullText?: () => string;
  emptyText: string;
  /** Used for the name of the shared file */
  shareName: string;
  onRefresh?: () => void;
  onClear?: () => void;
  highlighted?: boolean;
}

/** One block of diagnostic text that can be copied or shared on its own. */
export const ReportSection: React.FC<ReportSectionProps> = ({
  title,
  text,
  getFullText = () => text,
  emptyText,
  shareName,
  onRefresh,
  onClear,
  highlighted = false,
}) => {
  const { t } = useLauncher();
  const { copied, copy } = useReportCopy();

  const actions = [
    onRefresh && { label: t.system.refresh, onClick: onRefresh, needsText: false },
    {
      label: copied ? t.settings.diagCopied : t.system.copy,
      onClick: () => void copy(getFullText()),
      needsText: true,
    },
    { label: t.system.share, onClick: () => void shareReport(shareName, getFullText()), needsText: true },
    onClear && { label: t.system.clear, onClick: onClear, needsText: true },
  ].filter((action) => !!action);

  return (
    <div
      className="rounded-xl border flex flex-col overflow-hidden shrink-0"
      style={{
        backgroundColor: 'var(--sync-surface-subtle)',
        borderColor: highlighted ? 'var(--sync-accent)' : 'var(--sync-border)',
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-1.5 border-b"
        style={{ borderColor: 'var(--sync-border)' }}
      >
        <span className="text-xs font-bold" style={{ color: 'var(--sync-ink)' }}>
          {title}
          {highlighted && <span style={{ color: 'var(--sync-accent)' }}> · LIVE</span>}
        </span>
        <div className="flex items-center gap-1">
          {actions.map(({ label, onClick, needsText }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              disabled={needsText && !text}
              className="sync-press px-3 min-h-[40px] rounded-lg text-xs font-semibold disabled:opacity-40"
              style={{ color: 'var(--sync-accent)' }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <pre
        className="p-3 text-xs leading-relaxed font-mono overflow-auto max-h-[16rem] whitespace-pre-wrap break-all select-text"
        style={{ color: 'var(--sync-ink-muted)' }}
      >
        {text || emptyText}
      </pre>
    </div>
  );
};
