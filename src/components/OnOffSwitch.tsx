import React from 'react';

interface OnOffSwitchProps {
  isOn: boolean;
  onToggle: () => void;
  /** Name of the setting, for screen readers */
  label: string;
  disabled?: boolean;
  title?: string;
}

/**
 * Slider shaped like the one in Sync 3.4 MY20. Inside a `sync-switch-row` the whole row switches it,
 * so there is no need to aim while the car shakes.
 */
export const OnOffSwitch: React.FC<OnOffSwitchProps> = ({
  isOn,
  onToggle,
  label,
  disabled = false,
  title,
}) => (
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
    <span className="sync-switch-track block w-[4.25rem] h-8 p-[2px] rounded-full border">
      <span className="sync-switch-knob block h-full aspect-square rounded-full" />
    </span>
  </button>
);
