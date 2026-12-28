import React from 'react';
import type { DockTabId } from '../types/launcher';
import { buildGearPath } from '../lib/gearPath';

/** Rounded corners for shapes that are filled in one piece */
const SOLID = {
  fill: 'currentColor',
  stroke: 'currentColor',
  strokeWidth: 0.9,
  strokeLinejoin: 'round',
} as const;

const LINE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const HOLLOW_TILES = [
  [10, 6.2],
  [16.6, 6.2],
  [3.4, 13.4],
  [10, 13.4],
  [16.6, 13.4],
];

const BIG_GEAR = buildGearPath(9.3, 9.3, 12, 6.3, 7.8, 15);
const SMALL_GEAR = buildGearPath(18.2, 18.3, 8, 2.9, 4.2, 0);
const hole = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** Drawn after photos of the bottom bar of a real Sync 3 */
const GLYPHS: Record<'home' | DockTabId, React.ReactNode> = {
  home: (
    <>
      <path d="M3 11.6 12 4l9 7.6M6 9.4V20h4.1v-5.6h3.8V20H18V9.4" {...LINE} />
      <path d="M15.8 6.9V4.6h1.9v3.9Z" fill="currentColor" />
    </>
  ),
  audio: (
    <>
      <path d="M9.2 17.4V5.9l10-1.9v11.6" {...LINE} />
      <circle cx="6.7" cy="17.7" r="2.5" {...LINE} />
      <circle cx="16.7" cy="15.9" r="2.5" {...LINE} />
    </>
  ),
  climate: (
    <>
      <path d="M9.6 14.6V4a1.2 1.2 0 0 1 2.4 0v10.6a3.3 3.3 0 1 1-2.4 0Z" {...SOLID} />
      <path d="M12.4 4.9h3.2M12.4 8.2h2.4M12.4 11.5h3.2" {...LINE} />
    </>
  ),
  phone: (
    <path
      d="M3.6 3.7h3.8l1.2 5-2.3 2.2c1.5 3 3.8 5.3 6.8 6.8l2.2-2.3 5 1.2v3.8C11.2 20.4 3.6 12.8 3.6 3.7Z"
      {...SOLID}
    />
  ),
  nav: (
    <path
      transform="translate(1.6 1.6) scale(0.867)"
      fill="currentColor"
      fillRule="evenodd"
      d="M10.7 2.5a1.8 1.8 0 0 1 2.6 0l8.2 8.2a1.8 1.8 0 0 1 0 2.6l-8.2 8.2a1.8 1.8 0 0 1-2.6 0l-8.2-8.2a1.8 1.8 0 0 1 0-2.6ZM7.8 15.6h2.2v-2.8h3.2v2.6l4.3-3.7-4.3-3.7v2.6H7.8Z"
    />
  ),
  // Shape from Simple Icons (CC0)
  projection: (
    <path
      transform="translate(3.6 3.3) scale(0.7)"
      fill="currentColor"
      d="M12 0c-.6 0-1.11.32-1.39.8L.48 18.4a1.6 1.6 0 0 0 1.39 2.4h2l7.7-13.58.43-.77 8.13 14.35h2a1.6 1.6 0 0 0 1.39-2.4L13.39.8A1.6 1.6 0 0 0 12 0zm0 7.47l-9.07 16 .54.53L12 20.8l8.53 3.2.54-.53z"
    />
  ),
  apps: (
    <>
      <rect x="2.6" y="5.4" width="5.6" height="5.6" fill="currentColor" />
      {HOLLOW_TILES.map(([x, y]) => (
        <rect
          key={`${x} ${y}`}
          x={x}
          y={y}
          width="4"
          height="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      ))}
    </>
  ),
  settings: (
    <path
      fill="currentColor"
      fillRule="evenodd"
      d={`${BIG_GEAR}${hole(9.3, 9.3, 4.7)}${SMALL_GEAR}${hole(18.2, 18.3, 1.5)}`}
    />
  ),
  diagnostics: (
    <>
      <path d="M4.4 5.3c5-.9 10.2-.9 15.2 0 1.1 4.4 1.1 9 0 13.4-5 .9-10.2.9-15.2 0-1.1-4.4-1.1-9 0-13.4Z" {...LINE} />
      <path d="M6.3 12.3h2.7l1.6-3.7 2.5 6.8 1.7-3.9h2.9" {...LINE} strokeWidth={1.5} />
    </>
  ),
};

export const CarTabIcon: React.FC<{ name: 'home' | DockTabId; className?: string }> = ({
  name,
  className,
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {GLYPHS[name]}
  </svg>
);

/** The two settings tiles that look different in the real car */
export const CarSettingsTileIcon: React.FC<{
  id: 'display' | 'connectivity';
  className?: string;
}> = ({ id, className }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {id === 'display' ? (
      <path
        d="M6.5 8.3c6.3-1.1 12.7-1.1 19 0a1.8 1.8 0 0 1 1.5 1.5c.8 4.1.8 8.3 0 12.4a1.8 1.8 0 0 1-1.5 1.5c-6.3 1.1-12.7 1.1-19 0a1.8 1.8 0 0 1-1.5-1.5c-.8-4.1-.8-8.3 0-12.4a1.8 1.8 0 0 1 1.5-1.5Z"
        {...LINE}
      />
    ) : (
      <>
        <path d="M4.5 13a16.5 16.5 0 0 1 23 0M8.3 17a11 11 0 0 1 15.4 0M12.1 20.9a5.6 5.6 0 0 1 7.8 0" {...LINE} />
        <circle cx="16" cy="25" r="1.9" fill="currentColor" />
      </>
    )}
  </svg>
);
