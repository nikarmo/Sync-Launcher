import React from 'react';
import { useLauncher } from '../context/LauncherContext';

interface OnOffChoiceProps {
  isOn: boolean;
  onToggle: () => void;
  /** Name of the setting, for screen readers */
  label: string;
  /** Inside a tinted frame, where the usual quiet button would not stand out */
  framed?: boolean;
  disabled?: boolean;
  title?: string;
  className?: string;
}

/** Off and on side by side, like the other choices in the settings. */
export const OnOffChoice: React.FC<OnOffChoiceProps> = ({
  isOn,
  onToggle,
  label,
  framed = false,
  disabled = false,
  title,
  className = 'w-[8.5rem]',
}) => {
  const { t } = useLauncher();
  const quiet = framed ? 'var(--sync-surface)' : 'var(--sync-surface-subtle)';
  return (
    <div role="group" aria-label={label} title={title} className={`sync-choice grid grid-cols-2 gap-1.5 shrink-0 ${className}`}>
      {[false, true].map((value) => {
        const active = value === isOn;
        return (
          <button
            key={String(value)}
            type="button"
            disabled={disabled}
            aria-pressed={active}
            onClick={() => {
              if (!active) onToggle();
            }}
            className="sync-press px-1 min-h-[44px] rounded-lg border text-sm font-semibold whitespace-nowrap text-center disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              backgroundColor: active ? 'var(--sync-accent)' : quiet,
              borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
              color: active ? '#ffffff' : 'var(--sync-ink)',
            }}
          >
            {value ? t.common.switchOn : t.common.switchOff}
          </button>
        );
      })}
    </div>
  );
};
