import { useEffect, useRef } from 'react';
import { nextSpeedVolume, SpeedVolumeState } from '../lib/speedVolume';
import type { SoundSettings } from '../types/launcher';

/** A weak GPS signal reads as standing still, so the volume goes down only after a while. */
const QUIETER_AFTER_MS = 8000;
const LOOK_EVERY_MS = 2000;

interface SpeedVolumeOptions {
  speedMph: number;
  mode: SoundSettings['speedComp'];
  /** Keep everything as it is, e.g. in a tunnel or on the phone */
  paused: boolean;
  read: () => { level: number; max: number; muted: boolean } | null;
  /** Sets the level without showing the volume ring */
  write: (level: number) => void;
}

/** Louder music at higher speed. */
export function useSpeedVolume({ speedMph, mode, paused, read, write }: SpeedVolumeOptions): void {
  const stateRef = useRef<SpeedVolumeState | null>(null);
  const latestRef = useRef({ speedMph, read, write });
  latestRef.current = { speedMph, read, write };

  useEffect(() => {
    if (paused) return;
    const recent: number[] = [];
    const look = () => {
      const { speedMph: mph, read: readLevel, write: writeLevel } = latestRef.current;
      recent.push(mph * 1.60934);
      if (recent.length > QUIETER_AFTER_MS / LOOK_EVERY_MS) recent.shift();
      if (mode === 'off' && !stateRef.current?.boost) {
        stateRef.current = null;
        return;
      }
      const current = readLevel();
      if (!current) return;
      const speedKmh = Math.max(...recent);
      const { state, setTo } = nextSpeedVolume(stateRef.current, { ...current, speedKmh, mode });
      stateRef.current = state;
      if (setTo === null || !state) return;
      writeLevel(setTo);
      // The head unit may have fewer steps than the launcher and round the level
      stateRef.current = { ...state, level: readLevel()?.level ?? setTo };
    };
    const timer = window.setInterval(look, LOOK_EVERY_MS);
    return () => window.clearInterval(timer);
  }, [mode, paused]);
}
