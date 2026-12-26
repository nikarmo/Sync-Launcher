import React from 'react';
import type { Turn } from '../lib/routeTurns';

/** Drawn for right turns; left ones are mirrored. */
const ARROWS = {
  normal: 'M7 21v-8a4 4 0 0 1 4-4h9M15 4l5 5-5 5',
  slight: 'M8 21v-7l9.5-9.5M10 4h8v8',
  sharp: 'M6 21V5l12 12M18 8.5V17H9.5',
  straight: 'M12 21V4M5.5 10.5 12 4l6.5 6.5',
  uturn: 'M7 21V9a5 5 0 0 1 10 0v8M13 13.5l4 4 4-4',
  arrive: 'M6 21V4M6 4h12l-3 4.5 3 4.5H6',
};

export const TurnIcon: React.FC<{ turn: Turn; className?: string }> = ({ turn, className }) => {
  if (turn.kind === 'roundabout' && turn.exit) {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="12" cy="10" r="8" strokeWidth="2.25" />
        <path d="M12 18v4.5" strokeWidth="2.75" strokeLinecap="round" />
        <text x="12" y="14" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor" stroke="none">
          {turn.exit}
        </text>
      </svg>
    );
  }
  const shape =
    turn.kind === 'uturn' || turn.kind === 'arrive'
      ? turn.kind
      : turn.side === 'straight'
        ? 'straight'
        : turn.kind === 'fork' || turn.kind.endsWith('Ramp')
          ? 'slight'
          : turn.sharpness;
  // In right-hand traffic a U-turn goes to the left
  const mirrored = turn.kind === 'uturn' || (turn.side === 'left' && turn.kind !== 'arrive');
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      <path d={ARROWS[shape]} />
    </svg>
  );
};
