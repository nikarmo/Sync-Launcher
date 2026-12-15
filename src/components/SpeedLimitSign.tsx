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
        ? 'w-[28px] h-[34px] rounded border-2'
        : size === 'sm'
          ? 'w-[34px] h-[40px] rounded-md border-2'
          : size === 'lg'
            ? 'w-[44px] h-[52px] rounded-lg border-2'
            : 'w-[40px] h-[46px] rounded-lg border-2';
    const labelCls = size === 'xs' ? 'text-[5px]' : size === 'sm' ? 'text-[6px]' : 'text-[7px]';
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

  // Authentic European / Polish B-33 circular speed limit sign
  const circleCls =
    size === 'xs'
      ? 'w-[32px] h-[32px] border-[3px]'
      : size === 'sm'
        ? 'w-[38px] h-[38px] border-[3.5px]'
        : size === 'lg'
          ? 'w-[50px] h-[50px] border-[4.5px]'
          : 'w-[44px] h-[44px] border-[4px]';

  const textCls =
    size === 'xs'
      ? isThreeDigits
        ? 'text-[10px]'
        : 'text-[12px]'
      : size === 'sm'
        ? isThreeDigits
          ? 'text-[11px]'
          : 'text-[14px]'
        : size === 'lg'
          ? isThreeDigits
            ? 'text-[15px]'
            : 'text-[19px]'
          : isThreeDigits
            ? 'text-[13px]'
            : 'text-[17px]';

  return (
    <div
      title={title}
      aria-label={title}
      className={`flex items-center justify-center rounded-full shrink-0 select-none shadow-md transition-all ${circleCls} ${
        overspeed ? 'ring-2 ring-red-500/80 scale-105' : ''
      }`}
      style={{
        backgroundColor: '#ffffff',
        borderColor: '#dc2626',
        color: '#111827',
        boxShadow: overspeed
          ? '0 0 12px rgba(220, 38, 38, 0.7)'
          : '0 2px 6px rgba(0, 0, 0, 0.28)',
      }}
    >
      <span
        className={`font-display ${textCls} font-extrabold tabular-nums leading-none ${
          isThreeDigits ? 'tracking-tighter' : 'tracking-normal'
        }`}
      >
        {displayVal}
      </span>
    </div>
  );
};
