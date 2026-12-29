import React from 'react';

/** 0 is muted */
export type SoundLevel = 0 | 1 | 2 | 3;

const MAX_VOLUME = 30;
const WAVES = ['M19.5 12.3a5.2 5.2 0 0 1 0 7.4', 'M22.4 9.5a9.2 9.2 0 0 1 0 13', 'M25.2 6.8a13 13 0 0 1 0 18.4'];

export const soundLevelOf = (volume: number, muted: boolean): SoundLevel =>
  muted || volume <= 0 ? 0 : (Math.min(3, Math.ceil((volume / MAX_VOLUME) * 3)) as SoundLevel);

/**
 * What comes out of a speaker drawn on the left of a 32 x 32 icon. The waves above the volume stay
 * faintly visible, so that the icon does not change its size.
 */
export const SoundWaves: React.FC<{ level: SoundLevel; strokeWidth: number }> = ({ level, strokeWidth }) => (
  <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
    {level === 0 ? (
      <path d="m20.2 12.6 6.8 6.8m0-6.8-6.8 6.8" />
    ) : (
      WAVES.map((d, i) => <path key={d} d={d} opacity={i < level ? 1 : 0.25} />)
    )}
  </g>
);
