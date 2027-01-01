import React, { useEffect } from 'react';
import { useLauncher } from '../context/LauncherContext';
import { carWarnings, useCarWarning } from '../lib/carWarnings';
import { headlightsWatch, useHeadlightsReminder } from '../lib/headlights';
import { LAMP } from './Headlights';

const BATTERY = 'M3 8H21V19H3Z M6 8V5.5H9.5V8 M14.5 8V5.5H18V8 M6 13.5H10 M14 13.5H18 M16 11.5V15.5';
/** Drawn in 24 x 24; Android draws the same on top of other apps */
const ICONS = {
  hood: 'M21 17V12.5L17 11L13 6.5H9L7.5 11 M7.5 11L3 6.5 M21 17H3V12.5L7.5 11 M9 17A2 2 0 0 1 5 17 M19 17A2 2 0 0 1 15 17',
  door: 'M5 20V11L11 4H19V20Z M5 11.5H19 M14.5 15H16.5',
  trunk: 'M3 17V12.5L7 11L11 6.5H16 M16 6.5L20.5 3.5 M3 17H21V11.5L16 11 M9 17A2 2 0 0 1 5 17 M19 17A2 2 0 0 1 15 17',
  charging: BATTERY,
  battery: BATTERY,
  headlights: LAMP,
};

/** One thing at a time that needs the driver: it stays until it is fixed or touched. */
export const CarWarnings: React.FC = () => {
  const { settings, t } = useLauncher();
  const carWarning = useCarWarning();
  const lacksLights = useHeadlightsReminder();

  const warning =
    (settings.carWarnings ? carWarning : null) ??
    (lacksLights && settings.headlightsReminder ? 'headlights' : null);
  const text = warning ? t.carWarnings[warning] : '';
  const icon = warning ? ICONS[warning] : '';

  useEffect(() => headlightsWatch.setSpeed(settings.headlightsReminderKmh), [settings.headlightsReminderKmh]);

  useEffect(() => {
    const readLights = () => {
      const state = window.Sync3Android?.getHeadlights?.() ?? -1;
      headlightsWatch.setLights(state < 0 ? null : state === 1);
    };
    const readDoors = () => carWarnings.setDoors(window.Sync3Android?.getCarDoors?.() ?? 0, Date.now());
    const readRolling = () =>
      carWarnings.setRolling(window.Sync3Android?.isCarRolling?.() ?? false, Date.now());
    const readVolts = () =>
      carWarnings.setVolts(window.Sync3Android?.getCarBatteryVolts?.() ?? 0, Date.now());
    readLights();
    readDoors();
    readVolts();
    readRolling();
    window.addEventListener('sync3-android-headlights', readLights);
    window.addEventListener('sync3-android-car-doors', readDoors);
    window.addEventListener('sync3-android-car-rolling', readRolling);
    window.addEventListener('sync3-android-car-battery', readVolts);
    // The car tells only about changes, and a low voltage matters when it lasts
    const timer = window.setInterval(() => carWarnings.check(Date.now()), 10_000);
    return () => {
      window.removeEventListener('sync3-android-headlights', readLights);
      window.removeEventListener('sync3-android-car-doors', readDoors);
      window.removeEventListener('sync3-android-car-rolling', readRolling);
      window.removeEventListener('sync3-android-car-battery', readVolts);
      window.clearInterval(timer);
    };
  }, []);

  const dismiss = warning === 'headlights' ? headlightsWatch.dismiss : carWarnings.dismiss;
  // The same on top of other apps
  useEffect(() => {
    window.Sync3Android?.setCarWarning?.(text, icon);
    window.addEventListener('sync3-android-car-warning-dismissed', dismiss);
    return () => window.removeEventListener('sync3-android-car-warning-dismissed', dismiss);
  }, [text, icon, dismiss]);

  useEffect(() => {
    if (warning && settings.warningSound) window.Sync3Android?.playWarningChime?.();
  }, [warning, settings.warningSound]);

  if (!warning) return null;

  return (
    <button
      type="button"
      onClick={dismiss}
      className="absolute left-1/2 top-2.5 -translate-x-1/2 z-40 flex items-center gap-3 rounded-xl border px-5 min-h-[3.75rem] shadow-lg whitespace-nowrap"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: '#f59e0b',
        color: 'var(--sync-ink)',
      }}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-8 h-8 shrink-0"
        fill="none"
        stroke="#f59e0b"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={icon} />
      </svg>
      <span className="text-lg font-bold">{text}</span>
    </button>
  );
};
