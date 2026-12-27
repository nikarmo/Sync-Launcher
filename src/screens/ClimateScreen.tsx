import React from 'react';
import {
  ChevronDown,
  ChevronUp,
  Fan,
  Flame,
  Power,
  RefreshCw,
  Snowflake,
  Wind,
} from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { CarClimateView } from './CarClimateView';

export const ClimateScreen: React.FC = () => {
  const { isAndroidApk } = useLauncher();
  return isAndroidApk ? <CarClimateView /> : <DemoClimateControls />;
};

/** Interactive mock-up for the browser preview; not connected to any car. */
const DemoClimateControls: React.FC = () => {
  const { climate, updateClimate, adjustTemp, formatTemp, t } = useLauncher();

  const cycleSeat = (val: 0 | 1 | 2 | 3): 0 | 1 | 2 | 3 => {
    if (val === 0) return 3;
    return (val - 1) as 0 | 1 | 2 | 3;
  };

  const isWarmFlow = climate.driverTempF >= 74;
  const flowColor = !climate.power
    ? 'var(--sync-border)'
    : isWarmFlow
      ? 'var(--sync-heat)'
      : 'var(--sync-cool)';

  return (
    <div className="h-full w-full p-2.5 sm:p-3 grid grid-cols-1 md:grid-cols-12 md:grid-rows-[minmax(0,1fr)] gap-2.5 sm:gap-3 overflow-y-auto md:overflow-hidden">
      {/* DRIVER ZONE (Left) */}
      <section className="sync-panel md:col-span-3 rounded-xl p-2.5 sm:p-3 flex flex-col items-center justify-between gap-2 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y">
        <span className="text-xs font-semibold truncate max-w-full" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.climate.driverZone}
        </span>

        <div className="flex flex-col items-center gap-1.5 w-full max-w-[170px] min-w-0">
          <button
            type="button"
            onClick={() => adjustTemp('driver', 1)}
            aria-label="Increase driver temperature"
            className="sync-press w-full min-h-[clamp(40px,2.75rem,50px)] rounded-xl border flex items-center justify-center"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-heat)',
            }}
          >
            <ChevronUp className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.4} />
          </button>

          <div
            className="font-display text-[clamp(1.65rem,3.4vw,2.75rem)] leading-none font-bold tabular-nums py-1 whitespace-nowrap"
            style={{ color: climate.power ? 'var(--sync-ink)' : 'var(--sync-ink-subtle)' }}
          >
            {climate.power ? formatTemp(climate.driverTempF) : t.common.off}
          </div>

          <button
            type="button"
            onClick={() => adjustTemp('driver', -1)}
            aria-label="Decrease driver temperature"
            className="sync-press w-full min-h-[clamp(40px,2.75rem,50px)] rounded-xl border flex items-center justify-center"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-cool)',
            }}
          >
            <ChevronDown className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.4} />
          </button>
        </div>

        {/* Driver Heated & Cooled Seat Controls */}
        <div className="grid grid-cols-2 gap-1.5 w-full min-w-0">
          <button
            type="button"
            onClick={() =>
              updateClimate({
                driverSeatHeat: cycleSeat(climate.driverSeatHeat),
                driverSeatCool: 0,
              })
            }
            className="sync-press flex flex-col items-center justify-center gap-1 px-1 py-1.5 min-h-[clamp(46px,3.1rem,56px)] rounded-xl border min-w-0"
            style={{
              backgroundColor:
                climate.driverSeatHeat > 0 ? 'var(--sync-heat)' : 'var(--sync-surface-subtle)',
              borderColor:
                climate.driverSeatHeat > 0 ? 'var(--sync-heat)' : 'var(--sync-border)',
              color: climate.driverSeatHeat > 0 ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold truncate max-w-full">{t.climate.heat}</span>
            <div className="flex gap-1">
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className="w-2.5 h-1 rounded-full"
                  style={{
                    backgroundColor:
                      climate.driverSeatHeat >= lvl
                        ? '#ffffff'
                        : climate.driverSeatHeat > 0
                          ? 'rgba(255,255,255,0.3)'
                          : 'var(--sync-border-strong)',
                  }}
                />
              ))}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              updateClimate({
                driverSeatCool: cycleSeat(climate.driverSeatCool),
                driverSeatHeat: 0,
              })
            }
            className="sync-press flex flex-col items-center justify-center gap-1 px-1 py-1.5 min-h-[clamp(46px,3.1rem,56px)] rounded-xl border min-w-0"
            style={{
              backgroundColor:
                climate.driverSeatCool > 0 ? 'var(--sync-cool)' : 'var(--sync-surface-subtle)',
              borderColor:
                climate.driverSeatCool > 0 ? 'var(--sync-cool)' : 'var(--sync-border)',
              color: climate.driverSeatCool > 0 ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <Snowflake className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold truncate max-w-full">{t.climate.cool}</span>
            <div className="flex gap-1">
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className="w-2.5 h-1 rounded-full"
                  style={{
                    backgroundColor:
                      climate.driverSeatCool >= lvl
                        ? '#ffffff'
                        : climate.driverSeatCool > 0
                          ? 'rgba(255,255,255,0.3)'
                          : 'var(--sync-border-strong)',
                  }}
                />
              ))}
            </div>
          </button>
        </div>
      </section>

      {/* CENTER HVAC CONTROLS & AIRFLOW */}
      <section className="sync-panel md:col-span-6 rounded-xl p-2.5 sm:p-3 flex flex-col justify-between gap-2 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y">
        {/* Top Row: Power, Auto, A/C, Max A/C, Dual */}
        <div className="grid grid-cols-5 gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => updateClimate({ power: !climate.power })}
            className="sync-press flex flex-col items-center justify-center gap-0.5 px-1 min-h-[clamp(42px,2.85rem,50px)] rounded-xl border text-[clamp(12px,0.8125rem,16px)] font-semibold min-w-0"
            style={{
              backgroundColor: climate.power ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
              borderColor: climate.power ? 'var(--sync-accent)' : 'var(--sync-border)',
              color: climate.power ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <Power className="w-4 h-4 shrink-0" />
            <span className="truncate max-w-full">{t.climate.power}</span>
          </button>

          {(
            [
              { key: 'auto', label: 'AUTO' },
              { key: 'ac', label: 'A/C' },
              { key: 'maxAc', label: 'MAX A/C' },
              { key: 'dual', label: 'DUAL' },
            ] as const
          ).map(({ key, label }) => {
            const active = climate.power && climate[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  if (key === 'maxAc') {
                    const nextMax = !climate.maxAc;
                    updateClimate({
                      power: true,
                      maxAc: nextMax,
                      ac: nextMax ? true : climate.ac,
                      recirculate: nextMax ? true : climate.recirculate,
                      fanSpeed: nextMax ? 7 : 3,
                      driverTempF: nextMax ? 59 : 70,
                      passengerTempF: nextMax ? 59 : 72,
                    });
                  } else {
                    updateClimate({ power: true, [key]: !climate[key] });
                  }
                }}
                className="sync-press flex items-center justify-center px-1 min-h-[clamp(42px,2.85rem,50px)] rounded-xl border text-[clamp(12px,0.8125rem,16px)] font-bold whitespace-nowrap min-w-0 overflow-hidden"
                style={{
                  backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                  borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                  color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                }}
              >
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Middle: Cabin Airflow Silhouette + Vent Zone Buttons */}
        <div className="grid grid-cols-12 gap-2 items-center flex-1 min-h-0">
          <div className="col-span-5 flex items-center justify-center min-w-0">
            <svg viewBox="0 0 180 140" className="w-full max-w-[8.5rem] h-auto max-h-[6.5rem]">
              {/* Seated Driver Silhouette */}
              <circle cx="105" cy="36" r="14" fill="var(--sync-border-strong)" />
              <path
                d="M 96 56 L 116 56 L 122 96 L 80 100 L 70 124 L 58 124 L 68 90 L 94 86 Z"
                fill="var(--sync-border-strong)"
              />
              {/* Windshield Outline */}
              <path
                d="M 22 60 L 58 18"
                stroke="var(--sync-ink-muted)"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {/* Airflow Arrows */}
              {climate.ventWindshield && (
                <path
                  d="M 48 54 L 64 34"
                  stroke={flowColor}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              )}
              {climate.ventFace && (
                <path
                  d="M 48 64 L 82 54"
                  stroke={flowColor}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              )}
              {climate.ventFloor && (
                <path
                  d="M 48 80 L 66 108"
                  stroke={flowColor}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </div>

          <div className="col-span-7 grid grid-cols-2 gap-1.5">
            {(
              [
                { key: 'ventWindshield', label: t.climate.windshield },
                { key: 'ventFace', label: t.climate.panelVents },
                { key: 'ventFloor', label: t.climate.floorVents },
                { key: 'recirculate', label: t.climate.recirculate },
                { key: 'frontDefrost', label: t.climate.maxDefrost },
                { key: 'heatedWheel', label: t.climate.heatedWheel },
              ] as const
            ).map(({ key, label }) => {
              const active = climate[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => updateClimate({ power: true, auto: false, [key]: !active })}
                  className="sync-press flex items-center justify-center gap-1 px-1.5 min-h-[clamp(38px,2.55rem,46px)] rounded-xl border text-[clamp(12px,0.8125rem,16px)] font-semibold whitespace-nowrap min-w-0 overflow-hidden"
                  style={{
                    backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                    borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                    color: active ? 'var(--sync-on-color)' : 'var(--sync-ink)',
                  }}
                >
                  {key === 'recirculate' ? (
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Wind className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom: Fan Speed Stepped Controller (1-7) */}
        <div
          className="flex items-center gap-2 pt-2 border-t"
          style={{ borderColor: 'var(--sync-border)' }}
        >
          <button
            type="button"
            onClick={() =>
              updateClimate({
                power: climate.fanSpeed > 1,
                auto: false,
                fanSpeed: Math.max(0, climate.fanSpeed - 1),
              })
            }
            aria-label="Decrease fan speed"
            className="sync-press flex items-center justify-center w-11 h-11 rounded-xl border shrink-0"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-ink)',
            }}
          >
            <Fan className="w-4 h-4" />
          </button>

          <div className="flex-1 grid grid-cols-7 gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((lvl) => {
              const active = climate.power && climate.fanSpeed >= lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => updateClimate({ power: true, auto: false, fanSpeed: lvl })}
                  aria-label={`Fan speed ${lvl}`}
                  className="sync-press h-11 rounded-lg border flex items-end justify-center pb-1.5"
                  style={{
                    backgroundColor: active ? 'var(--sync-accent)' : 'var(--sync-surface-subtle)',
                    borderColor: active ? 'var(--sync-accent)' : 'var(--sync-border)',
                  }}
                >
                  <span
                    className="w-2.5 rounded-sm"
                    style={{
                      height: `${8 + lvl * 2.8}px`,
                      backgroundColor: active ? '#ffffff' : 'var(--sync-border-strong)',
                    }}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              updateClimate({
                power: true,
                auto: false,
                fanSpeed: Math.min(7, climate.fanSpeed + 1),
              })
            }
            aria-label="Increase fan speed"
            className="sync-press flex items-center justify-center w-11 h-11 rounded-xl border shrink-0"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-ink)',
            }}
          >
            <Fan className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* PASSENGER ZONE (Right) */}
      <section className="sync-panel md:col-span-3 rounded-xl p-2.5 sm:p-3 flex flex-col items-center justify-between gap-2 min-h-0 min-w-0 overflow-y-auto overscroll-contain touch-pan-y">
        <span className="text-xs font-semibold truncate max-w-full" style={{ color: 'var(--sync-ink-muted)' }}>
          {t.climate.passengerZone}
        </span>

        <div className="flex flex-col items-center gap-1.5 w-full max-w-[170px] min-w-0">
          <button
            type="button"
            onClick={() => adjustTemp('passenger', 1)}
            aria-label="Increase passenger temperature"
            className="sync-press w-full min-h-[clamp(40px,2.75rem,50px)] rounded-xl border flex items-center justify-center"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-heat)',
            }}
          >
            <ChevronUp className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.4} />
          </button>

          <div
            className="font-display text-[clamp(1.65rem,3.4vw,2.75rem)] leading-none font-bold tabular-nums py-1 whitespace-nowrap"
            style={{ color: climate.power ? 'var(--sync-ink)' : 'var(--sync-ink-subtle)' }}
          >
            {climate.power ? formatTemp(climate.passengerTempF) : t.common.off}
          </div>

          <button
            type="button"
            onClick={() => adjustTemp('passenger', -1)}
            aria-label="Decrease passenger temperature"
            className="sync-press w-full min-h-[clamp(40px,2.75rem,50px)] rounded-xl border flex items-center justify-center"
            style={{
              backgroundColor: 'var(--sync-surface-subtle)',
              borderColor: 'var(--sync-border)',
              color: 'var(--sync-cool)',
            }}
          >
            <ChevronDown className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.4} />
          </button>
        </div>

        {/* Passenger Heated & Cooled Seat Controls */}
        <div className="grid grid-cols-2 gap-1.5 w-full min-w-0">
          <button
            type="button"
            onClick={() =>
              updateClimate({
                passengerSeatHeat: cycleSeat(climate.passengerSeatHeat),
                passengerSeatCool: 0,
              })
            }
            className="sync-press flex flex-col items-center justify-center gap-1 px-1 py-1.5 min-h-[clamp(46px,3.1rem,56px)] rounded-xl border min-w-0"
            style={{
              backgroundColor:
                climate.passengerSeatHeat > 0 ? 'var(--sync-heat)' : 'var(--sync-surface-subtle)',
              borderColor:
                climate.passengerSeatHeat > 0 ? 'var(--sync-heat)' : 'var(--sync-border)',
              color: climate.passengerSeatHeat > 0 ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold truncate max-w-full">{t.climate.heat}</span>
            <div className="flex gap-1">
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className="w-2.5 h-1 rounded-full"
                  style={{
                    backgroundColor:
                      climate.passengerSeatHeat >= lvl
                        ? '#ffffff'
                        : climate.passengerSeatHeat > 0
                          ? 'rgba(255,255,255,0.3)'
                          : 'var(--sync-border-strong)',
                  }}
                />
              ))}
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              updateClimate({
                passengerSeatCool: cycleSeat(climate.passengerSeatCool),
                passengerSeatHeat: 0,
              })
            }
            className="sync-press flex flex-col items-center justify-center gap-1 px-1 py-1.5 min-h-[clamp(46px,3.1rem,56px)] rounded-xl border min-w-0"
            style={{
              backgroundColor:
                climate.passengerSeatCool > 0 ? 'var(--sync-cool)' : 'var(--sync-surface-subtle)',
              borderColor:
                climate.passengerSeatCool > 0 ? 'var(--sync-cool)' : 'var(--sync-border)',
              color: climate.passengerSeatCool > 0 ? 'var(--sync-on-color)' : 'var(--sync-ink)',
            }}
          >
            <Snowflake className="w-4 h-4 shrink-0" />
            <span className="text-xs font-semibold truncate max-w-full">{t.climate.cool}</span>
            <div className="flex gap-1">
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className="w-2.5 h-1 rounded-full"
                  style={{
                    backgroundColor:
                      climate.passengerSeatCool >= lvl
                        ? '#ffffff'
                        : climate.passengerSeatCool > 0
                          ? 'rgba(255,255,255,0.3)'
                          : 'var(--sync-border-strong)',
                  }}
                />
              ))}
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
