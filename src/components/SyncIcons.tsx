import React from 'react';
import {
  Fan,
  Home,
  LayoutGrid,
  Music2,
  Navigation,
  Phone,
  Settings,
} from 'lucide-react';
import { IconStyle, TabId } from '../types/launcher';

interface SyncIconProps {
  name: TabId;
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

function buildGearPath(
  cx: number,
  cy: number,
  teeth: number,
  rRoot: number,
  rTip: number,
  startAngleDeg = 0
): string {
  const step = (Math.PI * 2) / teeth;
  const startRad = (startAngleDeg * Math.PI) / 180;
  const pt = (r: number, angle: number) =>
    `${(cx + r * Math.cos(angle)).toFixed(2)} ${(cy + r * Math.sin(angle)).toFixed(2)}`;

  let d = '';
  let firstP1 = '';
  for (let i = 0; i < teeth; i++) {
    const base = startRad + i * step;
    const p1 = pt(rRoot, base - step * 0.24);
    const p2 = pt(rTip, base - step * 0.13);
    const p3 = pt(rTip, base + step * 0.13);
    const p4 = pt(rRoot, base + step * 0.24);
    if (i === 0) {
      firstP1 = p1;
      d += `M ${p1}`;
    } else {
      d += ` A ${rRoot} ${rRoot} 0 0 1 ${p1}`;
    }
    d += ` L ${p2} L ${p3} L ${p4}`;
  }
  d += ` A ${rRoot} ${rRoot} 0 0 1 ${firstP1} Z`;
  return d;
}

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

export const SyncTabIcon: React.FC<SyncIconProps> = ({
  name,
  iconStyle,
  className = 'w-[22px] h-[22px]',
  active = false,
}) => {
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

