import React from 'react';
import { Fan, Info } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { cabinTempText, useCarBattery } from '../lib/carData';

/** Temperature range shown on the cold-to-warm scale under each zone. */
const SCALE_MIN_C = 16;
const SCALE_MAX_C = 28;

const ZoneReadout: React.FC<{ label: string; celsius?: number; metric: boolean; dimmed: boolean }> = ({
  label,
  celsius,
  metric,
  dimmed,
}) => {
  const { lang } = useLauncher();
  const known = celsius !== undefined;
  const text = known ? cabinTempText(celsius, metric, lang) : '—';
  const position = known
    ? Math.max(0, Math.min(1, (celsius - SCALE_MIN_C) / (SCALE_MAX_C - SCALE_MIN_C))) * 100
    : 0;

  return (
    <div className="flex flex-col items-center justify-center gap-3 low:gap-2 px-3 half:px-2 min-w-0">
      <span
        className="text-sm font-semibold truncate max-w-full"
        style={{ color: 'var(--sync-ink-muted)' }}
      >
        {label}
      </span>
      <div
        className="font-display text-[clamp(3rem,8.5vw,6.5rem)] half:text-[5.2vw] leading-none font-medium tabular-nums whitespace-nowrap"
        style={{
          color: known ? 'var(--sync-ink)' : 'var(--sync-ink-subtle)',
          opacity: dimmed ? 0.45 : 1,
        }}
      >
        {text.replace('°', '')}
        {text.endsWith('°') && <span className="align-top text-[0.5em] leading-none">°</span>}
      </div>
      {known && (
        <div
          className="relative w-full max-w-[9rem] h-1 rounded-full"
          style={{
            background: 'linear-gradient(90deg, var(--sync-cool), var(--sync-heat))',
            opacity: dimmed ? 0.35 : 1,
          }}
        >
          <span
            className="absolute top-1/2 w-3 h-3 rounded-full border-2 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${position}%`,
              backgroundColor: 'var(--sync-ink)',
              borderColor: 'var(--sync-surface)',
            }}
          />
        </div>
      )}
    </div>
  );
};

/** What the car reports over CAN. No controls: the launcher cannot send climate commands. */
export const CarClimateView: React.FC = () => {
  const { carClimate, settings, lang, t } = useLauncher();
  const battery = useCarBattery(lang);

  if (!carClimate) {
    return (
      <div className="h-full w-full p-1.5">
        <section className="sync-panel h-full rounded-xl p-4 flex flex-col items-center justify-center gap-4 text-center">
          <Fan className="w-14 h-14" strokeWidth={1.4} style={{ color: 'var(--sync-ink-subtle)' }} />
          <p className="text-base font-semibold max-w-md" style={{ color: 'var(--sync-ink-muted)' }}>
            {t.climate.noCarData}
          </p>
        </section>
      </div>
    );
  }

  const { driverTempC, passengerTempC, fanSpeed, power, ac, dual, auto, recirculation } = carClimate;
  const metric = settings.units === 'metric';
  const isOff = power === false;
  const fanLevel = isOff ? 0 : (fanSpeed ?? 0);
  const fanSteps = Math.max(7, fanSpeed ?? 0);

  const indicators = [
    { label: t.climate.power, value: power },
    { label: 'A/C', value: ac },
    ...(auto === undefined ? [] : [{ label: 'AUTO', value: auto }]),
    ...(recirculation === undefined
      ? []
      : [{ label: t.climate.recirculate, value: recirculation }]),
    { label: 'DUAL', value: dual },
  ];
  const airflow = [
    { label: t.climate.windshield, value: carClimate.toWindshield },
    { label: t.climate.panelVents, value: carClimate.toFace },
    { label: t.climate.floorVents, value: carClimate.toFeet },
  ];

  return (
    <div className="h-full w-full p-1.5 overflow-hidden">
      <section className="sync-panel h-full rounded-xl flex flex-col overflow-hidden">
        <div className="flex-1 min-h-0 grid grid-cols-[1fr_1.15fr_1fr] py-3 low:py-1">
          <ZoneReadout
            label={t.climate.driverZone}
            celsius={driverTempC}
            metric={metric}
            dimmed={isOff}
          />

          <div
            className="flex flex-col items-center justify-center gap-4 half:gap-1.5 low:gap-2 px-4 half:px-2 border-x min-w-0"
            style={{ borderColor: 'var(--sync-border)' }}
          >
            <span className="text-sm font-semibold" style={{ color: 'var(--sync-ink-muted)' }}>
              {t.climate.fan}
            </span>
            <div className="flex items-center gap-3">
              <Fan
                className="w-12 h-12 low:w-8 low:h-8 shrink-0"
                strokeWidth={1.5}
                style={{ color: fanLevel > 0 ? 'var(--sync-accent)' : 'var(--sync-ink-subtle)' }}
              />
              <span
                className="font-display text-4xl low:text-3xl leading-none font-semibold tabular-nums"
                style={{ color: fanLevel > 0 ? 'var(--sync-ink)' : 'var(--sync-ink-subtle)' }}
              >
                {isOff ? t.common.off : (fanSpeed ?? '—')}
              </span>
            </div>
            <div className="flex items-end gap-1.5 w-full max-w-[15rem] h-12 low:h-8" aria-hidden="true">
              {Array.from({ length: fanSteps }, (_, i) => {
                const lit = i < fanLevel;
                return (
                  <span
                    key={i}
                    className="flex-1"
                    style={{
                      height: `${30 + (70 * (i + 1)) / fanSteps}%`,
                      background: lit ? 'var(--sync-accent)' : 'var(--sync-progress-track)',
                      opacity: lit ? 1 : 0.45,
                    }}
                  />
                );
              })}
            </div>
            {airflow.some(({ value }) => value !== undefined) && (
              <div className="flex justify-center gap-3 half:flex-wrap half:gap-x-2 half:gap-y-0 w-full text-xs font-semibold">
                {airflow.map(({ label, value }) => (
                  <span
                    key={label}
                    className="whitespace-nowrap"
                    style={{
                      color: value ? 'var(--sync-accent)' : 'var(--sync-ink-subtle)',
                      opacity: value ? 1 : 0.6,
                    }}
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </div>

          <ZoneReadout
            label={t.climate.passengerZone}
            celsius={passengerTempC}
            metric={metric}
            dimmed={isOff}
          />
        </div>

        {/* Status lamps: a lit bar under the label means on, as on the Sync 3.4 climate buttons */}
        <div
          className="grid border-t shrink-0"
          style={{
            borderColor: 'var(--sync-border)',
            gridTemplateColumns: `repeat(${indicators.length}, minmax(0, 1fr))`,
          }}
        >
          {indicators.map(({ label, value }, i) => (
            <div
              key={label}
              className={`flex flex-col items-center justify-center half:justify-between half:px-0.5 gap-2 low:gap-1.5 py-3 low:py-2 ${i > 0 ? 'border-l' : ''}`}
              style={{ borderColor: 'var(--sync-border)' }}
            >
              <span
                className="text-base low:text-sm half:text-xs font-bold whitespace-nowrap half:whitespace-normal half:text-center half:leading-tight half:my-auto"
                style={{ color: value ? 'var(--sync-ink)' : 'var(--sync-ink-muted)' }}
              >
                {label}
                <span className="font-medium half:sr-only" style={{ color: 'var(--sync-ink-muted)' }}>
                  {' · '}
                  {value === undefined ? '—' : value ? t.common.on : t.common.off}
                </span>
              </span>
              <span
                className="w-16 half:w-10 h-1"
                style={{
                  background: value ? 'var(--sync-accent)' : 'var(--sync-progress-track)',
                  opacity: value ? 1 : 0.45,
                }}
              />
            </div>
          ))}
        </div>

        <p
          className="flex items-center gap-2 px-3 py-1.5 low:py-1 border-t text-xs shrink-0"
          style={{ borderColor: 'var(--sync-border)', color: 'var(--sync-ink-muted)' }}
        >
          <Info className="w-4 h-4 shrink-0" />
          <span>{t.climate.viewOnly}</span>
          {battery && (
            <span className="ml-auto text-sm whitespace-nowrap">
              {t.modals.obd.batteryVoltage}{' '}
              <b className="tabular-nums" style={{ color: 'var(--sync-ink)' }}>
                {battery}
              </b>
            </span>
          )}
        </p>
      </section>
    </div>
  );
};
