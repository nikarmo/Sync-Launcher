import React from 'react';
import { useLauncher, usePlaybackPosition } from '../context/LauncherContext';

// Own components, so the once-a-second position update does not re-render whole screens.

export const TrackProgressBar: React.FC<{ seekable?: boolean }> = ({ seekable = false }) => {
  const { currentTrack, seekTrack } = useLauncher();
  const elapsedSec = usePlaybackPosition();
  const pct = Math.min(100, Math.max(0, (elapsedSec / Math.max(1, currentTrack.durationSec)) * 100));

  return (
    <>
      <div
        className={`pointer-events-none absolute left-0 rounded-full transition-[width] duration-150 ${
          seekable ? 'h-[6px]' : 'h-[5px]'
        }`}
        style={{ width: `${pct}%`, backgroundColor: 'var(--sync-progress-fill)' }}
      />
      {seekable && currentTrack.durationSec > 0 && (
        <input
          type="range"
          min={0}
          max={currentTrack.durationSec}
          value={elapsedSec}
          onChange={(e) => seekTrack(Number(e.target.value))}
          aria-label="Track playback position"
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      )}
    </>
  );
};

export const TrackElapsed: React.FC<{ format: (sec: number) => string }> = ({ format }) => (
  <span>{format(usePlaybackPosition())}</span>
);
