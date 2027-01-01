import { useSyncExternalStore } from 'react';

/** The most urgent first */
export type CarWarning = 'hood' | 'door' | 'trunk' | 'charging' | 'battery';
const WARNINGS: CarWarning[] = ['hood', 'door', 'trunk', 'charging', 'battery'];

/** Bits of the car's message */
const DOORS = 0xf0;
const TRUNK = 0x08;
const HOOD = 0x04;
const MOVING_FROM_KMH = 5;
/** A running engine keeps the battery at 13.5-14.5 V */
const CHARGED_FROM_V = 12.5;
const NOT_CHARGING_AFTER_MS = 60_000;
/** The lights and the radio alone pull a healthy battery down to about 11.8 V, and starting far lower */
const WEAK_BELOW_V = 11.5;
const RECOVERED_FROM_V = 12;
const WEAK_AFTER_MS = 120_000;
/** After such a gap the head unit was asleep, and the voltage from before it says nothing */
const ASLEEP_AFTER_MS = 90_000;

/** Decides what to warn about from the doors, the battery and the speed. Silent in cars that report none. */
export function createCarWarnings() {
  let doors = 0;
  let volts = 0;
  let wasFast = false;
  let isMoving = false;
  let isRolling = false;
  let lowSince: number | null = null;
  let weakSince: number | null = null;
  let checkedAt = -Infinity;
  let current: CarWarning | null = null;
  const active = new Set<CarWarning>();
  const dismissed = new Set<CarWarning>();
  const listeners = new Set<() => void>();

  const set = (warning: CarWarning, isOn: boolean) => {
    if (isOn) {
      active.add(warning);
    } else {
      active.delete(warning);
      dismissed.delete(warning);
    }
  };

  const publish = () => {
    const next = WARNINGS.find((warning) => active.has(warning) && !dismissed.has(warning)) ?? null;
    if (next === current) return;
    current = next;
    listeners.forEach((listener) => listener());
  };

  const check = (now: number) => {
    if (now - checkedAt > ASLEEP_AFTER_MS) lowSince = weakSince = null;
    checkedAt = now;
    lowSince = volts > 0 && volts < CHARGED_FROM_V ? (lowSince ?? now) : null;
    weakSince = volts > 0 && volts < WEAK_BELOW_V ? (weakSince ?? now) : null;

    set('hood', (isRolling || isMoving) && (doors & HOOD) !== 0);
    set('door', (isRolling || isMoving) && (doors & DOORS) !== 0);
    set('trunk', (isRolling || isMoving) && (doors & TRUNK) !== 0);
    if (lowSince === null) set('charging', false);
    else if (isMoving && now - lowSince >= NOT_CHARGING_AFTER_MS) set('charging', true);
    if (volts >= RECOVERED_FROM_V) set('battery', false);
    else if (weakSince !== null && now - weakSince >= WEAK_AFTER_MS) set('battery', true);
    publish();
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    current: () => current,
    check,
    setDoors(bits: number, now: number) {
      doors = bits;
      check(now);
    },
    /** What the car itself says, where it does: sooner than the GPS */
    setRolling(rolling: boolean, now: number) {
      isRolling = rolling;
      check(now);
    },
    setVolts(value: number, now: number) {
      volts = value;
      check(now);
    },
    onSpeed(kmh: number, now: number) {
      // One position alone can be a GPS mistake
      const isFast = kmh > MOVING_FROM_KMH;
      if (isFast === wasFast) isMoving = isFast;
      wasFast = isFast;
      check(now);
    },
    /** Until the same thing goes wrong again */
    dismiss() {
      if (current) dismissed.add(current);
      publish();
    },
  };
}

export const carWarnings = createCarWarnings();

export const useCarWarning = () => useSyncExternalStore(carWarnings.subscribe, carWarnings.current);
