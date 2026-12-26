import type { SoundSettings } from '../types/launcher';

/** Speeds in km/h at which the music gets one step (of 30) louder. */
const STEPS_AT: Record<SoundSettings['speedComp'], number[]> = {
  off: [],
  low: [60, 100],
  medium: [50, 80, 110],
  high: [40, 60, 80, 100, 120],
};
/** Slowing down a little must not make the volume go up and down. */
const SLACK_KMH = 8;
const MAX_LEVEL = 30;

export interface SpeedVolumeState {
  /** Steps added for the speed at the moment */
  boost: number;
  /** What the driver would hear standing still */
  base: number;
  /** Level after the last look, to tell when the driver changed it */
  level: number;
}

export function boostFor(mode: SoundSettings['speedComp'], speedKmh: number, current: number): number {
  const steps = STEPS_AT[mode];
  const rising = steps.filter((at) => speedKmh >= at).length;
  const falling = steps.filter((at) => speedKmh >= at - SLACK_KMH).length;
  return Math.max(rising, Math.min(current, falling));
}

/** Returns the level to set, or null. The driver's own changes always win. */
export function nextSpeedVolume(
  previous: SpeedVolumeState | null,
  now: { level: number; muted: boolean; speedKmh: number; mode: SoundSettings['speedComp'] }
): { state: SpeedVolumeState | null; setTo: number | null } {
  if (now.muted) return { state: previous, setTo: null };
  const boost = boostFor(now.mode, now.speedKmh, previous?.boost ?? 0);
  if (!previous) {
    return { state: { boost, base: Math.max(0, now.level - boost), level: now.level }, setTo: null };
  }
  const base =
    now.level === previous.level ? previous.base : Math.max(0, now.level - previous.boost);
  const state = { boost, base, level: now.level };
  // Turned down to silence stays silent
  if (boost === previous.boost || now.level === 0) return { state, setTo: null };
  return { state, setTo: Math.min(MAX_LEVEL, base + boost) };
}
