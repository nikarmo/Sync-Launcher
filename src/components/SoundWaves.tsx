import React from 'react';

/** 0 is muted */
export type SoundLevel = 0 | 1 | 2 | 3;

/** Outline of the speaker in the 32 x 32 icon */
export const SPEAKER = 'M5 12.6h4.6l6.2-5.1v17l-6.2-5.1H5a1 1 0 0 1-1-1v-4.8a1 1 0 0 1 1-1Z';
const WAVES = ['M19.5 12.3a5.2 5.2 0 0 1 0 7.4', 'M22.4 9.5a9.2 9.2 0 0 1 0 13', 'M25.2 6.8a13 13 0 0 1 0 18.4'];

export const soundLevelOf = (volume: number, max: number, muted: boolean): SoundLevel =>
  muted || volume <= 0 ? 0 : (Math.min(3, Math.ceil((volume / max) * 3)) as SoundLevel);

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

/** The speaker of the bars and of the volume window */
export const SpeakerIcon: React.FC<{ level: SoundLevel; className?: string; style?: React.CSSProperties }> = ({
  level,
  className,
  style,
}) => (
  <svg viewBox="3 3 26 26" fill="none" className={className} style={style} aria-hidden="true">
    <path d={SPEAKER} stroke="currentColor" strokeWidth={1.9} strokeLinejoin="round" />
    <SoundWaves level={level} strokeWidth={1.9} />
  </svg>
);
