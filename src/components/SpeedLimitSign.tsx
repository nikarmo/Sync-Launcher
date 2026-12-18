import React from 'react';
import { formatSpeedLimitValue } from '../services/speedLimit';
import { UnitSystem } from '../types/launcher';

interface SpeedLimitSignProps {
  limitKmh: number;
  units: UnitSystem;
  overspeed?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  roadName?: string;
  titlePrefix?: string;
}

export const SpeedLimitSign: React.FC<SpeedLimitSignProps> = ({
  limitKmh,
  units,
  overspeed = false,
  size = 'md',
  roadName,
  titlePrefix = 'Limit',
}) => {
  const displayVal = formatSpeedLimitValue(limitKmh, units);
  const isThreeDigits = displayVal >= 100;
  const title = roadName
    ? `${titlePrefix}: ${displayVal} ${units === 'metric' ? 'km/h' : 'mph'} · ${roadName}`
    : `${titlePrefix}: ${displayVal} ${units === 'metric' ? 'km/h' : 'mph'}`;

  if (units === 'imperial') {
    const boxCls =
      size === 'xs'
        ? 'w-[1.75rem] h-[2.125rem] rounded border-2'
        : size === 'sm'
          ? 'w-[2.125rem] h-[2.5rem] rounded-md border-2'
          : size === 'lg'
            ? 'w-[2.75rem] h-[3.25rem] rounded-lg border-2'
            : 'w-[2.5rem] h-[2.875rem] rounded-lg border-2';
    const labelCls =
      size === 'xs' ? 'text-[0.3125rem]' : size === 'sm' ? 'text-[0.375rem]' : 'text-[0.4375rem]';
    const numCls =
      size === 'xs'
        ? 'text-xs'
        : size === 'sm'
          ? 'text-sm'
          : size === 'lg'
            ? 'text-lg'
            : 'text-base';

    return (
      <div
        title={title}
        aria-label={title}
        className={`flex flex-col items-center justify-center shrink-0 select-none shadow-md transition-transform ${boxCls} ${
          overspeed ? 'ring-2 ring-red-500 animate-pulse' : ''
        }`}
        style={{
          backgroundColor: '#ffffff',
          borderColor: overspeed ? '#dc2626' : '#111827',
          color: '#111827',
        }}
      >
        <span className={`${labelCls} font-extrabold uppercase leading-none tracking-tight`}>
          LIMIT
        </span>
        <span className={`font-display ${numCls} font-extrabold tabular-nums leading-none mt-0.5`}>
          {displayVal}
        </span>
      </div>
    );
  }

  // Authentic European / Polish B-33 circular speed limit sign (SVG for exact optical centering)
  const remSize = size === 'xs' ? 2 : size === 'sm' ? 2.375 : size === 'lg' ? 3.125 : 2.75;
  const fontSize = isThreeDigits ? 31 : 40;

  return (
    <div
      title={title}
      aria-label={title}
      className={`inline-flex items-center justify-center rounded-full shrink-0 select-none transition-all ${
        overspeed ? 'ring-2 ring-red-500/80 scale-105' : ''
      }`}
      style={{
        width: `${remSize}rem`,
        height: `${remSize}rem`,
        boxShadow: overspeed
          ? '0 0 12px rgba(220, 38, 38, 0.7)'
          : '0 2px 5px rgba(0, 0, 0, 0.26)',
      }}
    >
      <svg
        viewBox="0 0 100 100"
        className="block w-full h-full"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r="44.5"
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth="11"
        />
        <text
          x="50"
          y="51"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#111827"
          fontSize={fontSize}
          fontWeight="800"
          letterSpacing={isThreeDigits ? '-2' : '-0.5'}
          style={{
            fontFamily: 'var(--font-display)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {displayVal}
        </text>
      </svg>
    </div>
  );
};
