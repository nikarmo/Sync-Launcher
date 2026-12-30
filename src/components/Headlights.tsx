import React from 'react';
import { useLauncher } from '../context/LauncherContext';
import { useHeadlights } from '../lib/headlights';

/** Drawn in 24 x 24 */
export const LAMP =
  'M13 5 C19 5 21.5 8.5 21.5 12 S19 19 13 19 C11.5 17 11 14.5 11 12 S11.5 7 13 5 Z M8 6.5 L2.5 8 M7.5 10.2 L2.5 11.7 M7.5 13.9 L2.5 15.4 M8 17.6 L2.5 19.1';

/** In the colour of the other icons in the bar. Nothing while the lights are off or not reported. */
export const HeadlightsLamp: React.FC = () => {
  const { settings, t } = useLauncher();
  const isOn = useHeadlights();
  if (!isOn || !settings.headlightsLamp) return null;
  return (
    <span
      role="img"
      aria-label={t.headlights.on}
      title={t.headlights.on}
      className="flex items-center ml-2.5 px-1 shrink-0"
      style={{ color: 'var(--sync-ink-muted)' }}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-[1.4375rem] h-[1.4375rem]"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={LAMP} />
      </svg>
    </span>
  );
};
