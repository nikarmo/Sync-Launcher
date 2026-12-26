import React from 'react';
import { useLauncher } from '../context/LauncherContext';

interface OnOffSwitchProps {
  isOn: boolean;
  onToggle: () => void;
  /** Name of the setting, for screen readers */
  label: string;
  disabled?: boolean;
  title?: string;
}

/**
 * Slider with its state written on it. Inside a `sync-switch-row` the whole row switches it,
 * so there is no need to aim while the car shakes.
 */
export const OnOffSwitch: React.FC<OnOffSwitchProps> = ({
  isOn,
  onToggle,
  label,
  disabled = false,
  title,
}) => {
  const { t } = useLauncher();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={onToggle}
      className="sync-switch ml-auto shrink-0 min-h-[44px] flex items-center disabled:opacity-60 disabled:cursor-not-allowed"
    >
      <span
        className="sync-switch-track grid grid-cols-2 items-center w-[5.25rem] h-[2.375rem] p-[3px] rounded-lg border text-xs font-bold"
        style={{
          backgroundColor: isOn ? 'var(--sync-accent)' : 'var(--sync-surface)',
          backgroundImage: isOn ? 'var(--sync-switch-shine)' : undefined,
          borderColor: isOn ? 'var(--sync-accent)' : 'var(--sync-ink-muted)',
          color: isOn ? '#ffffff' : 'var(--sync-ink-muted)',
        }}
      >
        <span
          className={`sync-switch-knob col-start-1 row-start-1 h-full rounded-md ${isOn ? 'translate-x-full' : ''}`}
          style={{ backgroundColor: isOn ? 'var(--sync-switch-knob)' : 'var(--sync-ink-muted)' }}
        />
        <span className={`row-start-1 text-center ${isOn ? 'col-start-1' : 'col-start-2'}`}>
          {isOn ? t.common.switchOn : t.common.switchOff}
        </span>
      </span>
    </button>
  );
};
