import { useSyncExternalStore } from 'react';

const MOVING_FROM_KMH = 5;
/** Standing this long ends a drive, so the next one gets its own reminder */
const DRIVE_ENDS_AFTER_MS = 5 * 60 * 1000;

/** Decides when to remind about the headlights. They stay `null` in cars that do not report them. */
export function createHeadlightsWatch() {
  let lights: boolean | null = null;
  let isReminding = false;
  let wasDismissed = false;
  let wasFast = false;
  let lastMovingAt = -Infinity;
  let remindsFromKmh = 10;
  const listeners = new Set<() => void>();

  const remind = (wanted: boolean) => {
    if (wanted === isReminding) return;
    isReminding = wanted;
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getLights: () => lights,
    isReminding: () => isReminding,
    setLights(on: boolean | null) {
      if (on === lights) return;
      lights = on;
      if (on) wasDismissed = false;
      if (on !== false) isReminding = false;
      listeners.forEach((listener) => listener());
    },
    /** Reminds above this speed */
    setSpeed(kmh: number) {
      remindsFromKmh = kmh;
    },
    onSpeed(kmh: number, now: number) {
      if (kmh >= MOVING_FROM_KMH) {
        if (now - lastMovingAt > DRIVE_ENDS_AFTER_MS) wasDismissed = false;
        lastMovingAt = now;
      }
      // One position alone can be a GPS mistake
      const isFast = kmh > remindsFromKmh;
      if (isFast && wasFast && lights === false && !wasDismissed) remind(true);
      wasFast = isFast;
    },
    dismiss() {
      wasDismissed = true;
      remind(false);
    },
  };
}

export const headlightsWatch = createHeadlightsWatch();

/** Whether the headlights are on; null when the car does not say it */
export const useHeadlights = () =>
  useSyncExternalStore(headlightsWatch.subscribe, headlightsWatch.getLights);

export const useHeadlightsReminder = () =>
  useSyncExternalStore(headlightsWatch.subscribe, headlightsWatch.isReminding);
