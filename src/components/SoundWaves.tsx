import React from 'react';

/** 0 is muted */
export type SoundLevel = 0 | 1 | 2 | 3;

/** Outline of the speaker in the 32 x 32 icon */
export const SPEAKER = 
  'M6.2 12.2h3a2 2 0 0 0 1.25-.44l4.1-3.3A1.5 1.5 0 0 1 17 9.63v12.74a1.5 1.5 0 0 1-2.45 1.17l-4.1-3.3a2 2 0 0 0-1.25-.44h-3A2.2 2.2 0 0 1 4 17.6v-3.2a2.2 2.2 0 0 1 2.2-2.2Z';
/** Its right edge */
export const SPEAKER_EDGE = 17;
/** Clear space between the lines, the same for thick and thin ones */
const TO_WAVE = 3.3;
const TO_CROSS = 3.6;
const BETWEEN_WAVES = 1.7;

export const soundLevelOf = (volume: number, max: number, muted: boolean): SoundLevel =>
  muted || volume <= 0 ? 0 : (Math.min(3, Math.ceil((volume / max) * 3)) as SoundLevel);

/**
 * What comes out of a speaker drawn on the left of a 32 x 32 icon. The waves above the volume stay
 * faintly visible, so that the icon does not change its size.
 */
export const SoundWaves: React.FC<{ level: SoundLevel; strokeWidth: number; edge?: number }> = ({
  level,
  strokeWidth,
  edge = SPEAKER_EDGE,
}) => {
  const inner = edge + TO_WAVE + strokeWidth;
  const outer = inner + BETWEEN_WAVES + strokeWidth;
  return (
    <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round">
      {level === 0 ? (
        <path d={`M${edge + TO_CROSS + strokeWidth} 13.4l5.2 5.2m0-5.2-5.2 5.2`} />
      ) : (
        <>
          <path d={`M${inner} 12.4a5.2 5.2 0 0 1 0 7.2`} opacity={level > 1 ? 1 : 0.25} />
          <path d={`M${outer} 9a10 10 0 0 1 0 14`} opacity={level > 2 ? 1 : 0.25} />
        </>
      )}
    </g>
  );
};

/** The speaker of the bars and of the volume window */
export const SpeakerIcon: React.FC<{ level: SoundLevel; className?: string; style?: React.CSSProperties }> = ({
  level,
  className,
  style,
}) => (
  <svg viewBox="2.6 2.1 27.8 27.8" fill="none" className={className} style={style} aria-hidden="true">
    <path d={SPEAKER} stroke="currentColor" strokeWidth={2.1} strokeLinejoin="round" />
    <SoundWaves level={level} strokeWidth={2.1} />
  </svg>
);
