import React from 'react';
import { Info } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';

/** What the car reports over CAN. No controls: the launcher cannot send climate commands. */
export const CarClimateView: React.FC = () => {
  const { carClimate, settings, t } = useLauncher();

  const temp = (celsius?: number) => {
    if (celsius === undefined) return '—';
    return settings.units === 'metric'
      ? `${Number(celsius.toFixed(1))}°`
      : `${Math.round((celsius * 9) / 5 + 32)}°`;
  };
  const onOff = (value?: boolean) =>
    value === undefined ? '—' : value ? t.common.on : t.common.off;

  const tiles = [
    { label: t.climate.driverZone, value: temp(carClimate?.driverTempC) },
    { label: t.climate.passengerZone, value: temp(carClimate?.passengerTempC) },
    { label: t.climate.fan, value: carClimate?.fanSpeed?.toString() ?? '—' },
    { label: t.climate.power, value: onOff(carClimate?.power) },
    { label: 'A/C', value: onOff(carClimate?.ac) },
    { label: 'DUAL', value: onOff(carClimate?.dual) },
  ];

  return (
    <div className="h-full w-full p-2.5 sm:p-3 flex flex-col gap-2.5 sm:gap-3 overflow-y-auto">
      <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3 min-h-0">
        {tiles.map(({ label, value }) => (
          <section
            key={label}
            className="sync-panel rounded-xl p-3 flex flex-col items-center justify-center gap-2 min-w-0"
          >
            <span
              className="text-sm font-semibold truncate max-w-full"
              style={{ color: 'var(--sync-ink-muted)' }}
            >
              {label}
            </span>
            <span
              className="font-display text-4xl font-bold tabular-nums"
              style={{ color: value === '—' ? 'var(--sync-ink-subtle)' : 'var(--sync-ink)' }}
            >
              {value}
            </span>
          </section>
        ))}
      </div>
      <p
        className="flex items-center gap-2 px-1 text-sm shrink-0"
        style={{ color: 'var(--sync-ink-muted)' }}
      >
        <Info className="w-4 h-4 shrink-0" />
        <span>{carClimate ? t.climate.viewOnly : t.climate.noCarData}</span>
      </p>
    </div>
  );
};
