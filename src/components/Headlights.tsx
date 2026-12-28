import React, { useEffect } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { headlightsWatch, useHeadlights, useHeadlightsReminder } from '../lib/headlights';

const LampIcon: React.FC<{ className: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M13 5 C19 5 21.5 8.5 21.5 12 S19 19 13 19 C11.5 17 11 14.5 11 12 S11.5 7 13 5 Z" />
    <path d="M8 6.5 L2.5 8 M7.5 10.2 L2.5 11.7 M7.5 13.9 L2.5 15.4 M8 17.6 L2.5 19.1" />
  </svg>
);

/** Green as on the instrument cluster. Nothing while the lights are off or not reported. */
export const HeadlightsLamp: React.FC = () => {
  const { settings, t } = useLauncher();
  const isOn = useHeadlights();
  if (!isOn || !settings.headlightsLamp) return null;
  return (
    <span
      role="img"
      aria-label={t.headlights.on}
      title={t.headlights.on}
      className="flex items-center px-1 shrink-0"
      style={{ color: 'var(--sync-success)' }}
    >
      <LampIcon className="w-[1.375rem] h-[1.375rem]" />
    </span>
  );
};

/** Appears after moving off without the lights and stays until they are on or it is touched. */
export const HeadlightsReminder: React.FC = () => {
  const { settings, t } = useLauncher();
  const isReminding = useHeadlightsReminder() && settings.headlightsReminder;

  useEffect(() => {
    const read = () => {
      const state = window.Sync3Android?.getHeadlights?.() ?? -1;
      headlightsWatch.setLights(state < 0 ? null : state === 1);
    };
    read();
    window.addEventListener('sync3-android-headlights', read);
    window.addEventListener('sync3-android-headlights-dismissed', headlightsWatch.dismiss);
    return () => {
      window.removeEventListener('sync3-android-headlights', read);
      window.removeEventListener('sync3-android-headlights-dismissed', headlightsWatch.dismiss);
    };
  }, []);

  // The same reminder on top of other apps
  useEffect(() => window.Sync3Android?.setHeadlightsReminder?.(isReminding), [isReminding]);

  if (!isReminding) return null;

  return (
    <button
      type="button"
      onClick={headlightsWatch.dismiss}
      className="absolute left-1/2 top-2.5 -translate-x-1/2 z-40 flex items-center gap-3 rounded-xl border px-5 min-h-[3.75rem] shadow-lg whitespace-nowrap"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: '#f59e0b',
        color: 'var(--sync-ink)',
      }}
    >
      <span style={{ color: '#f59e0b' }}>
        <LampIcon className="w-8 h-8" />
      </span>
      <span className="text-lg font-bold">{t.headlights.turnOn}</span>
    </button>
  );
};
