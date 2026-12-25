import React from 'react';
import { Music2 } from 'lucide-react';
import { MediaTrack } from '../types/launcher';

export const CoverArt: React.FC<{ track: MediaTrack }> = ({ track }) =>
  track.coverUrl ? (
    <img
      src={track.coverUrl}
      alt={track.album}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover"
    />
  ) : (
    <span className="w-full h-full flex items-center justify-center">
      <Music2 className="w-2/5 h-2/5" style={{ color: 'var(--sync-ink-muted)' }} />
    </span>
  );
