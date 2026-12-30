import React from 'react';
import { SoundLevel, SoundWaves } from './SoundWaves';
import type { SettingsTileIconId, TabIconId } from './SyncIcons';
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
const GLYPHS: Record<TabIconId, React.ReactNode> = {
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
  projection: (
    <path
      transform="translate(1.236 1.1) scale(0.026)"
      fill="currentColor"
      d="M140 682C100 675 78 628 95 585L362 120A62 62 0 0 1 466 120L733 585C750 628 728 675 688 682L490 312A88 88 0 0 0 338 312ZM378 345A41 41 0 0 1 450 345L647 690C662 725 642 752 610 745L414 684 218 745C186 752 166 725 181 690Z"
    />
  ),
  carplay: (
    <g transform="translate(2.2 0.84) scale(0.93)">
      <path d="M17.6 5.2A8.8 8.8 0 1 0 17.6 18.8" {...LINE} strokeWidth={2.5} />
      <path
        fill="currentColor"
        d="M9.6 8.4A1.1 1.1 0 0 1 11.3 7.5L17.7 11.1A1.05 1.05 0 0 1 17.7 12.9L11.3 16.5A1.1 1.1 0 0 1 9.6 15.6Z"
      />
    </g>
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

export const CarTabIcon: React.FC<{ name: TabIconId; className?: string }> = ({
  name,
  className,
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {GLYPHS[name]}
  </svg>
);

const SCREEN =
  'M6.5 8.3c6.3-1.1 12.7-1.1 19 0a1.8 1.8 0 0 1 1.5 1.5c.8 4.1.8 8.3 0 12.4a1.8 1.8 0 0 1-1.5 1.5c-6.3 1.1-12.7 1.1-19 0a1.8 1.8 0 0 1-1.5-1.5c-.8-4.1-.8-8.3 0-12.4a1.8 1.8 0 0 1 1.5-1.5Z';

/** Drawn after photos of the settings of a real Sync 3 in a Ford; Lincoln has some of them different */
const SETTINGS_TILES: Record<SettingsTileIconId, React.ReactNode> = {
  display: <path d={SCREEN} {...LINE} />,
  // "General" in the car
  appearance: (
    <>
      <path d="M5 9.5h22M5 16h22M5 22.5h22" {...LINE} />
      <path d="M20.5 7.1v4.8M11.5 13.6v4.8M20.5 20.1v4.8" {...LINE} strokeWidth={3.2} strokeLinecap="butt" />
    </>
  ),
  clock: (
    <>
      <circle cx="16" cy="16" r="10" {...LINE} />
      <path d="M16 9.8v6.6l4.1 2.7" {...LINE} />
    </>
  ),
  audio: <path d="M4 12.6h4.6l7.2-4.9v16.6l-7.2-4.9H4Z" {...LINE} />,
  connectivity: (
    <g transform="translate(0 -1.6)">
      <path d="M4.5 13a16.5 16.5 0 0 1 23 0M8.3 17a11 11 0 0 1 15.4 0M12.1 20.9a5.6 5.6 0 0 1 7.8 0" {...LINE} />
      <circle cx="16" cy="25" r="1.9" fill="currentColor" />
    </g>
  ),
  vehicle: (
    <g transform="translate(0.8 -0.4) scale(0.95)">
      <path
        d="M5.6 21.3H4.4a1.7 1.7 0 0 1-1.7-1.7v-1.9c0-1.2.8-2.2 2-2.5l4.5-1c2.6-2.7 5.7-4.1 9.3-4.1 3.5 0 6.3 1.2 8.7 3.6l1.4 1.5c.5.5.7 1.1.7 1.8v2.6a1.7 1.7 0 0 1-1.7 1.7h-1M12.4 21.3h7.4"
        {...LINE}
      />
      <circle cx="9" cy="21.7" r="2.7" {...LINE} />
      <circle cx="23.2" cy="21.7" r="2.7" {...LINE} />
    </g>
  ),
  // "General" in a Lincoln
  system: <g transform="translate(3.5 3.5) scale(1.04)">{GLYPHS.settings}</g>,
  // Not in the car
  diagnostics: (
    <>
      <path d={SCREEN} {...LINE} />
      <path d="M9.4 16.4h3.2l2.2-4.9 3 8.8 2-4.6h2.8" {...LINE} />
    </>
  ),
};

export const CarSettingsTileIcon: React.FC<{
  id: SettingsTileIconId;
  soundLevel: SoundLevel;
  className?: string;
}> = ({
  id,
  soundLevel,
  className,
}) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {SETTINGS_TILES[id]}
    {id === 'audio' && <SoundWaves level={soundLevel} strokeWidth={LINE.strokeWidth} edge={15.8} />}
  </svg>
);
