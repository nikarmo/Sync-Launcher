import React from 'react';
import {
  Activity,
  Fan,
  Home,
  LayoutGrid,
  Music2,
  Navigation,
  Phone,
  Settings,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { buildGearPath } from '../lib/gearPath';
import { DockTabId, IconStyle, ProjectionKind } from '../types/launcher';
import { CarSettingsTileIcon, CarTabIcon } from './CarIcons';
import { SoundLevel, SoundWaves } from './SoundWaves';

export type TabIconId = 'home' | DockTabId | 'carplay';

export const tabIcon = (id: 'home' | DockTabId, projectionKind: ProjectionKind): TabIconId =>
  id === 'projection' && projectionKind === 'carplay' ? 'carplay' : id;

interface SyncIconProps {
  name: TabIconId;
  iconStyle: IconStyle;
  className?: string;
  active?: boolean;
}

/**
 * Sync 3.4 OEM outline vector glyphs (Set 1: classic Sync 3.4 shapes).
 */
const Sync34HomeSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Authentic Ford Sync 3.4 MY20 house: thin crisp outline, mathematically centered at (12, 12) */}
    <path
      d="M15.7 7.25V5.05h1.75v3.62Z"
      fill="currentColor"
      stroke="none"
    />
    <path
      d="M3.2 11.4L12 4.2l8.8 7.2"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.65 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.2 8.95V19.8h3.9v-5.5h3.8v5.5h3.9V8.95"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.65 : 1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Sync34AudioSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M9.5 17.6V5.6l10-1.8v11.5"
      stroke="currentColor"
      strokeWidth={active ? 2.15 : 1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 9.1l10-1.8"
      stroke="currentColor"
      strokeWidth={active ? 2.0 : 1.8}
      strokeLinecap="round"
    />
    <ellipse
      cx="6.8"
      cy="17.8"
      rx="3.05"
      ry="2.35"
      transform="rotate(-14 6.8 17.8)"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.05 : 1.85}
    />
    <ellipse
      cx="16.8"
      cy="15.7"
      rx="3.05"
      ry="2.35"
      transform="rotate(-14 16.8 15.7)"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.05 : 1.85}
    />
  </svg>
);

const Sync34ClimateSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 10.2C11.2 6.8 12.6 3.5 15.5 3.2c2.1-.2 3.1 1.7 1.8 3.6-1 1.5-2.6 2.3-4 3.4Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.7}
      strokeLinejoin="round"
    />
    <path
      d="M13.8 12c3.4-.8 6.7.6 7 3.5.2 2.1-1.7 3.1-3.6 1.8-1.5-1-2.3-2.6-3.4-4Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.7}
      strokeLinejoin="round"
    />
    <path
      d="M12 13.8c.8 3.4-.6 6.7-3.5 7-2.1.2-3.1-1.7-1.8-3.6 1-1.5 2.6-2.3 4-3.4Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.7}
      strokeLinejoin="round"
    />
    <path
      d="M10.2 12c-3.4.8-6.7-.6-7-3.5-.2-2.1 1.7-3.1 3.6-1.8 1.5 1 2.3 2.6 3.4 4Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.7}
      strokeLinejoin="round"
    />
    <circle
      cx="12"
      cy="12"
      r="2.1"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.9 : 1.7}
    />
  </svg>
);

const Sync34PhoneSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.6 3.6c.75-.5 1.78-.38 2.36.32l1.82 2.22a1.75 1.75 0 0 1-.16 2.4l-1.36 1.24c.96 2.02 2.54 3.6 4.56 4.56l1.24-1.36a1.75 1.75 0 0 1 2.4-.16l2.22 1.82c.7.58.82 1.61.32 2.36l-.82 1.22c-.76 1.13-2.12 1.66-3.44 1.35-5.6-1.32-10.02-5.74-11.34-11.34-.31-1.32.22-2.68 1.35-3.44L6.6 3.6Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.1 : 1.9}
      strokeLinejoin="round"
    />
  </svg>
);

const Sync34NavSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.2L19.4 18.8a.65.65 0 0 1-.87.87L12 16.2l-6.53 3.47a.65.65 0 0 1-.87-.87L12 3.2Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.1 : 1.9}
      strokeLinejoin="round"
    />
    <path
      d="M12 4.4V15.6"
      stroke="currentColor"
      strokeWidth={active ? 1.5 : 1.35}
      strokeLinecap="round"
      opacity={0.75}
    />
  </svg>
);

const Sync34AppsSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="3.5"
      y="3.5"
      width="7.2"
      height="7.2"
      rx="1.8"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.05 : 1.85}
    />
    <rect
      x="3.5"
      y="13.3"
      width="7.2"
      height="7.2"
      rx="1.8"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.05 : 1.85}
    />
    <rect
      x="13.3"
      y="13.3"
      width="7.2"
      height="7.2"
      rx="1.8"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2.05 : 1.85}
    />
    <path
      d="M16.9 4.3v5.6M14.1 7.1h5.6"
      stroke="currentColor"
      strokeWidth={active ? 2.25 : 2.1}
      strokeLinecap="round"
    />
  </svg>
);

const SYNC34_SINGLE_GEAR_PATH = buildGearPath(12, 12, 8, 6.7, 9.0, 0);
const MY20_BIG_GEAR_PATH = buildGearPath(9.4, 9.2, 8, 4.65, 6.05, 22.5);
const MY20_SMALL_GEAR_PATH = buildGearPath(17.6, 17.2, 7, 2.45, 3.5, 10);

const Sync34SettingsSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d={SYNC34_SINGLE_GEAR_PATH}
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.95 : 1.75}
      strokeLinejoin="round"
    />
    <circle
      cx="12"
      cy="12"
      r="3.2"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.95 : 1.75}
    />
  </svg>
);

/**
 * Authentic Ford Sync 3.4 MY20 Factory Bottom Bar Icon Pack (Set 2):
 * - Audio: single-beam eighth note pair (pure outline)
 * - Climate: vertical thermometer with right scale ticks & bulb
 * - Phone: classic curved outline handset
 * - Nav: hollow circle surrounding centered upward arrowhead
 * - Apps: 3x2 tile grid with solid top-left square and 5 hollow squares
 * - Settings: dual interlocking hollow gears (large top-left + small bottom-right)
 */
const Sync34My20AudioSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M9.6 17.4V6.4L18.2 4.4v10.8"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <ellipse
      cx="7.3"
      cy="17.6"
      rx="2.35"
      ry="1.85"
      transform="rotate(-16 7.3 17.6)"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
    />
    <ellipse
      cx="15.9"
      cy="15.5"
      rx="2.35"
      ry="1.85"
      transform="rotate(-16 15.9 15.5)"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
    />
  </svg>
);

const Sync34My20ClimateSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    {/* Thermometer tube outline */}
    <path
      d="M9.7 5.2a1.9 1.9 0 0 1 3.8 0v9.55a3.35 3.35 0 1 1-3.8 0V5.2Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
      strokeLinejoin="round"
    />
    {/* Filled bottom bulb & lower liquid column matching Sync 3.4 thermometer */}
    <circle cx="11.6" cy="17.5" r="2.2" fill="currentColor" />
    <rect x="10.55" y="12.3" width="2.1" height="5.1" rx="1.05" fill="currentColor" />
    {/* Right-side scale tick marks */}
    <path
      d="M14.2 6.6h2.2M14.2 9.2h1.8M14.2 11.8h2.2"
      stroke="currentColor"
      strokeWidth={active ? 1.4 : 1.3}
      strokeLinecap="round"
    />
  </svg>
);

const Sync34My20PhoneSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.6 3.6c.75-.5 1.78-.38 2.36.32l1.82 2.22a1.75 1.75 0 0 1-.16 2.4l-1.36 1.24c.96 2.02 2.54 3.6 4.56 4.56l1.24-1.36a1.75 1.75 0 0 1 2.4-.16l2.22 1.82c.7.58.82 1.61.32 2.36l-.82 1.22c-.76 1.13-2.12 1.66-3.44 1.35-5.6-1.32-10.02-5.74-11.34-11.34-.31-1.32.22-2.68 1.35-3.44L6.6 3.6Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
      strokeLinejoin="round"
    />
  </svg>
);

const Sync34My20NavSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="8.7"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
    />
    <path
      d="M12 6.8L16.1 16.3L12 14.1L7.9 16.3Z"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 1.45 : 1.35}
      strokeLinejoin="round"
    />
  </svg>
);

const Sync34My20AppsSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => {
  const sw = active ? 1.4 : 1.3;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Row 1: solid top-left square + two outline squares */}
      <rect x="3.5" y="6.3" width="4.4" height="4.4" rx="0.55" fill="currentColor" stroke="currentColor" strokeWidth={0.75} />
      <rect x="9.8" y="6.3" width="4.4" height="4.4" rx="0.55" fill="none" stroke="currentColor" strokeWidth={sw} />
      <rect x="16.1" y="6.3" width="4.4" height="4.4" rx="0.55" fill="none" stroke="currentColor" strokeWidth={sw} />
      {/* Row 2: three outline squares */}
      <rect x="3.5" y="13.1" width="4.4" height="4.4" rx="0.55" fill="none" stroke="currentColor" strokeWidth={sw} />
      <rect x="9.8" y="13.1" width="4.4" height="4.4" rx="0.55" fill="none" stroke="currentColor" strokeWidth={sw} />
      <rect x="16.1" y="13.1" width="4.4" height="4.4" rx="0.55" fill="none" stroke="currentColor" strokeWidth={sw} />
    </svg>
  );
};

const Sync34My20SettingsSvg: React.FC<{ className?: string; active?: boolean }> = ({ className, active }) => {
  const sw = active ? 1.4 : 1.3;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* Authentic Sync 3.4 MY20 interlocking hollow dual-gear outlines */}
      <path
        d={MY20_BIG_GEAR_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinejoin="round"
      />
      <path
        d={MY20_SMALL_GEAR_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinejoin="round"
      />
    </svg>
  );
};

const Sync34DiagnosticsSvg: React.FC<{ className?: string; active?: boolean }> = ({
  className,
  active,
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect
      x="3"
      y="4.5"
      width="18"
      height="15"
      rx="2.6"
      stroke="currentColor"
      strokeWidth={active ? 2.0 : 1.8}
    />
    <path
      d="M5.6 12.2h3.1l1.7-4.3 2.7 7.8 2-4.7 1.3 1.2h2"
      stroke="currentColor"
      strokeWidth={active ? 2.0 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Sync34My20DiagnosticsSvg: React.FC<{ className?: string; active?: boolean }> = ({
  className,
  active,
}) => {
  const sw = active ? 1.45 : 1.35;
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {/* MY20 thin open diagnostic brackets + crisp pulse waveform */}
      <path
        d="M3.2 8.2V6.1A2.1 2.1 0 0 1 5.3 4h2.5M16.2 4h2.5a2.1 2.1 0 0 1 2.1 2.1v2.1M20.8 15.8v2.1a2.1 2.1 0 0 1-2.1 2.1h-2.5M7.8 20H5.3a2.1 2.1 0 0 1-2.1-2.1v-2.1"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.2 12.3h3.2l1.8-4.8 3.1 9.1 2.2-5.6 1.4 1.3h1.9"
        stroke="currentColor"
        strokeWidth={sw}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/** The Android Auto or CarPlay mark as an outline, in every icon style */
const ProjectionSvg: React.FC<{ mark: React.ReactNode; className?: string; strokeWidth: number; size: number }> = ({
  mark,
  className,
  strokeWidth,
  size,
}) => (
  <svg
    viewBox={`${12 - size / 2} ${11.7 - size / 2} ${size} ${size}`}
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth * (size / 24)}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {mark}
  </svg>
);

const CARPLAY_SIZE = { modern: 25.5, sync34: 28.5, 'sync34-my20': 31 };

const PROJECTION_MARKS = {
  projection: (
    <>
      <path d="M4.5 19A2.3 2.3 0 0 1 2.2 15.6L10 2A2.3 2.3 0 0 1 14 2L21.8 15.6A2.3 2.3 0 0 1 19.5 19" />
      <path d="M10.9 10.1A1.25 1.25 0 0 1 13.1 10.1L19 20.6A1.05 1.05 0 0 1 17.7 22.1L12 20.1 6.3 22.1A1.05 1.05 0 0 1 5 20.6Z" />
    </>
  ),
  carplay: (
    <g transform="translate(1.6 0)">
      <path d="M18.8 4A10.3 10.3 0 1 0 18.8 19.4" />
      <path d="M9.6 7.6A1.1 1.1 0 0 1 11.3 6.7L18.6 10.8A1.05 1.05 0 0 1 18.6 12.6L11.3 16.7A1.1 1.1 0 0 1 9.6 15.8Z" />
    </g>
  ),
};

/** Beside the plain icons of the other audio sources */
export const ProjectionSourceIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className,
  style,
}) => {
  const { settings } = useLauncher();
  return (
    <span className={className} style={style}>
      <SyncTabIcon
        name={tabIcon('projection', settings.projectionKind)}
        iconStyle="modern"
        className="w-full h-full"
      />
    </span>
  );
};

export const SyncTabIcon: React.FC<SyncIconProps> = ({
  name,
  iconStyle,
  className = 'w-[22px] h-[22px]',
  active = false,
}) => {
  if (iconStyle === 'sync-car') return <CarTabIcon name={name} className={className} />;
  if (name === 'projection' || name === 'carplay') {
    const width = iconStyle === 'sync34-my20' ? 1.35 : iconStyle === 'sync34' ? 1.6 : 1.85;
    return (
      <ProjectionSvg
        mark={PROJECTION_MARKS[name]}
        className={className}
        strokeWidth={active ? width + 0.1 : width}
        // As high as its neighbours, whose drawings leave different margins
        size={name === 'carplay' ? CARPLAY_SIZE[iconStyle] : iconStyle === 'sync34-my20' ? 33 : 29.5}
      />
    );
  }
  if (iconStyle === 'sync34-my20') {
    switch (name) {
      case 'home':
        return <Sync34HomeSvg className={className} active={active} />;
      case 'audio':
        return <Sync34My20AudioSvg className={className} active={active} />;
      case 'climate':
        return <Sync34My20ClimateSvg className={className} active={active} />;
      case 'phone':
        return <Sync34My20PhoneSvg className={className} active={active} />;
      case 'nav':
        return <Sync34My20NavSvg className={className} active={active} />;
      case 'apps':
        return <Sync34My20AppsSvg className={className} active={active} />;
      case 'settings':
        return <Sync34My20SettingsSvg className={className} active={active} />;
      case 'diagnostics':
        return <Sync34My20DiagnosticsSvg className={className} active={active} />;
    }
  }

  if (iconStyle === 'sync34') {
    switch (name) {
      case 'home':
        return <Sync34HomeSvg className={className} active={active} />;
      case 'audio':
        return <Sync34AudioSvg className={className} active={active} />;
      case 'climate':
        return <Sync34ClimateSvg className={className} active={active} />;
      case 'phone':
        return <Sync34PhoneSvg className={className} active={active} />;
      case 'nav':
        return <Sync34NavSvg className={className} active={active} />;
      case 'apps':
        return <Sync34AppsSvg className={className} active={active} />;
      case 'settings':
        return <Sync34SettingsSvg className={className} active={active} />;
      case 'diagnostics':
        return <Sync34DiagnosticsSvg className={className} active={active} />;
    }
  }

  const strokeWidth = active ? 2.2 : 1.85;
  switch (name) {
    case 'home':
      return <Home className={className} strokeWidth={2.2} />;
    case 'audio':
      return <Music2 className={className} strokeWidth={strokeWidth} />;
    case 'climate':
      return <Fan className={className} strokeWidth={strokeWidth} />;
    case 'phone':
      return <Phone className={className} strokeWidth={strokeWidth} />;
    case 'nav':
      return <Navigation className={className} strokeWidth={strokeWidth} />;
    case 'apps':
      return <LayoutGrid className={className} strokeWidth={strokeWidth} />;
    case 'settings':
      return <Settings className={className} strokeWidth={strokeWidth} />;
    case 'diagnostics':
      return <Activity className={className} strokeWidth={strokeWidth} />;
  }
};

export type SettingsTileIconId =
  | 'display'
  | 'appearance'
  | 'clock'
  | 'audio'
  | 'connectivity'
  | 'vehicle'
  | 'diagnostics'
  | 'system';

const SYSTEM_GEAR = buildGearPath(16, 16, 10, 8.8, 11.6, 0);

/**
 * Authentic Ford Sync 3.4 MY20 thin-outline vector icons for every Settings tile.
 */
export const SyncMy20SettingsTileIcon: React.FC<{
  id: SettingsTileIconId;
  iconStyle: IconStyle;
  /** Loudness for the speaker of the sound tile */
  soundLevel: SoundLevel;
  className?: string;
}> = ({ id, iconStyle, soundLevel, className = 'w-12 h-12' }) => {
  if (iconStyle === 'sync-car') {
    return <CarSettingsTileIcon id={id} soundLevel={soundLevel} className={className} />;
  }
  const sw = 1.3;
  switch (id) {
    case 'display':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Sleek Sync 3.4 MY20 head-unit display bezel + sun brightness glyph */}
          <rect
            x="3.5"
            y="5.5"
            width="25"
            height="17"
            rx="2.2"
            stroke="currentColor"
            strokeWidth={sw}
          />
          <path
            d="M11.5 26.5h9M16 22.5v4"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <circle cx="16" cy="14" r="3" stroke="currentColor" strokeWidth={sw} />
          <path
            d="M16 8.4v1.3M16 18.3v1.3M10.4 14h1.3M20.3 14h1.3M12.05 10.05l.9.9M19.05 17.05l.9.9M19.95 10.05l-.9.9M12.95 17.05l-.9.9"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'system':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d={SYSTEM_GEAR} stroke="currentColor" strokeWidth={sw} strokeLinejoin="round" />
          <circle cx="16" cy="16" r="4.2" stroke="currentColor" strokeWidth={sw} />
        </svg>
      );
    case 'appearance':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* MY20 thin-outline theme & layout cards with crisp contrast swatches */}
          <rect
            x="4"
            y="5.5"
            width="24"
            height="21"
            rx="2.4"
            stroke="currentColor"
            strokeWidth={sw}
          />
          <path d="M4 10.5h24" stroke="currentColor" strokeWidth={sw} />
          <path d="M4 21.5h24" stroke="currentColor" strokeWidth={sw} />
          {/* Left tile + right stacked tiles inside MY20 preview */}
          <rect x="7" y="13" width="8.5" height="6" rx="1" stroke="currentColor" strokeWidth={sw} />
          <rect
            x="18"
            y="13"
            width="7"
            height="2.4"
            rx="0.7"
            fill="currentColor"
            opacity="0.85"
          />
          <rect
            x="18"
            y="16.6"
            width="7"
            height="2.4"
            rx="0.7"
            stroke="currentColor"
            strokeWidth={1.1}
          />
          {/* Minimal MY20 dock ticks */}
          <path
            d="M9.5 24h2M15 24h2M20.5 24h2"
            stroke="currentColor"
            strokeWidth={1.35}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Authentic Ford Sync 3.4 MY20 minimal analog clock */}
          <circle cx="16" cy="16" r="11.5" stroke="currentColor" strokeWidth={sw} />
          <path
            d="M16 6.8v1.6M16 23.6v1.6M6.8 16h1.6M23.6 16h1.6"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <path
            d="M16 16V10.4M16 16l4.6 2.6"
            stroke="currentColor"
            strokeWidth={1.45}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="1.25" fill="currentColor" />
        </svg>
      );
    case 'audio':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Authentic Ford Sync 3.4 MY20 thin speaker + concentric sound arcs */}
          <path
            d="M5 12.6h4.6l6.2-5.1v17l-6.2-5.1H5a1 1 0 0 1-1-1v-4.8a1 1 0 0 1 1-1Z"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <SoundWaves level={soundLevel} strokeWidth={sw} />
        </svg>
      );
    case 'connectivity':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Authentic Ford Sync 3.4 MY20 Bluetooth rune + wireless signal waves */}
          <path
            d="M8.5 11.2l9 9-4.5 4.3V7.5l4.5 4.3-9 9"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M21 12.3a5.2 5.2 0 0 1 0 7.4"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <path
            d="M24.2 9.2a9.5 9.5 0 0 1 0 13.6"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'vehicle':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* Authentic Ford Sync 3.4 MY20 front car silhouette */}
          <path
            d="M6.5 15.2l2.1-5.6A2.6 2.6 0 0 1 11 7.9h10a2.6 2.6 0 0 1 2.4 1.7l2.1 5.6"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4.8 17.3a2.2 2.2 0 0 1 2.2-2.1h18a2.2 2.2 0 0 1 2.2 2.1v4.4a1.3 1.3 0 0 1-1.3 1.3H6.1a1.3 1.3 0 0 1-1.3-1.3v-4.4Z"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <path
            d="M7.2 23v2.2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V23M20.8 23v2.2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V23"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
          <circle cx="9.2" cy="19.1" r="1.25" stroke="currentColor" strokeWidth={1.2} />
          <circle cx="22.8" cy="19.1" r="1.25" stroke="currentColor" strokeWidth={1.2} />
          <path
            d="M13 19.6h6"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
          />
        </svg>
      );
    case 'diagnostics':
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          {/* MY20 thin diagnostic frame + crisp CAN-Bus signal waveform */}
          <path
            d="M4.5 11.2V7.8A2.8 2.8 0 0 1 7.3 5h3.5M21.2 5h3.5a2.8 2.8 0 0 1 2.8 2.8v3.4M27.5 20.8v3.4a2.8 2.8 0 0 1-2.8 2.8h-3.5M10.8 27H7.3a2.8 2.8 0 0 1-2.8-2.8v-3.4"
            stroke="currentColor"
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.2 16.4h4.1l2.3-6.4 4.1 12 2.9-7.4 1.8 1.8h2.4"
            stroke="currentColor"
            strokeWidth={1.4}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
};

/**
 * Authentic Ford Sync 3.4 MY20 thin-outline media transport icons:
 * |◁◁  |  ▷ / ||  |  ▷▷|
 */
export const My20PrevIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-5' }) => (
  <svg viewBox="0 0 28 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M4.6 4.4V15.6"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="square"
    />
    <path
      d="M6.4 10L14.4 4.5V15.5L6.4 10Z"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinejoin="round"
    />
    <path
      d="M14.6 10L22.6 4.5V15.5L14.6 10Z"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinejoin="round"
    />
  </svg>
);

export const My20PlayIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M5.6 4.2L15.8 10L5.6 15.8V4.2Z"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinejoin="round"
    />
  </svg>
);

export const My20PauseIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M6.8 4.4V15.6M13.2 4.4V15.6"
      stroke="currentColor"
      strokeWidth={1.45}
      strokeLinecap="square"
    />
  </svg>
);

export const My20NextIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-5' }) => (
  <svg viewBox="0 0 28 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M13.4 10L5.4 4.5V15.5L13.4 10Z"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinejoin="round"
    />
    <path
      d="M21.6 10L13.6 4.5V15.5L21.6 10Z"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinejoin="round"
    />
    <path
      d="M23.4 4.4V15.6"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="square"
    />
  </svg>
);

