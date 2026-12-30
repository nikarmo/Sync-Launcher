import React, { useEffect, useState } from 'react';
import { Fan } from 'lucide-react';
import { useLauncher } from '../context/LauncherContext';
import { cabinTempText } from '../lib/carData';

const VISIBLE_MS = 3000;
const FAN_STEPS = [1, 2, 3, 4, 5, 6, 7];

/** Shown for a moment after somebody changes the climate on the car's panel. */
export const ClimatePopup: React.FC = () => {
  const { activeTab, carClimate, settings, lang, t } = useLauncher();
  /** Counts the changes, so that each one starts the time again */
  const [change, setChange] = useState(0);

  useEffect(() => {
    const onChange = () => setChange((count) => count + 1);
    window.addEventListener('sync3-android-climate-touched', onChange);
    return () => window.removeEventListener('sync3-android-climate-touched', onChange);
  }, []);

  useEffect(() => {
    if (change === 0) return;
    const id = window.setTimeout(() => setChange(0), VISIBLE_MS);
    return () => window.clearTimeout(id);
  }, [change]);

  if (change === 0 || !settings.climatePopup || !carClimate || activeTab === 'climate') return null;

  const { driverTempC, passengerTempC, fanSpeed = 0 } = carClimate;
  const temperature = (celsius?: number) =>
    celsius === undefined ? '—' : cabinTempText(celsius, settings.units === 'metric', lang);
  const state = [
    carClimate.auto && 'AUTO',
    carClimate.ac && 'A/C',
    carClimate.dual && 'DUAL',
    carClimate.recirculation && t.climate.recirculate,
  ].filter(Boolean);
  const vents = [
    { label: t.climate.windshield, isOpen: carClimate.toWindshield },
    { label: t.climate.panelVents, isOpen: carClimate.toFace },
    { label: t.climate.floorVents, isOpen: carClimate.toFeet },
  ];
  const temperatureClass = 'font-display text-4xl low:text-3xl leading-none tabular-nums w-[5.5rem]';

  return (
    <div
      role="status"
      className="pointer-events-none absolute left-1/2 bottom-2.5 -translate-x-1/2 z-40 w-[35rem] max-w-[calc(100%-1.25rem)] min-h-[5.25rem] low:min-h-[4.5rem] flex items-center justify-between gap-3 rounded-xl border px-5 py-2 shadow-lg"
      style={{
        backgroundColor: 'var(--sync-surface-raised)',
        borderColor: 'var(--sync-border-strong)',
        color: 'var(--sync-ink)',
      }}
    >
      {carClimate.power === false ? (
        <span className="mx-auto text-lg font-bold">
          {t.dock.climate} · {t.common.off}
        </span>
      ) : (
        <>
          <span className={temperatureClass}>{temperature(driverTempC)}</span>
          <span className="flex flex-col items-center gap-1 min-w-0">
            <span className="flex items-center gap-2.5">
              <Fan className="w-6 h-6" strokeWidth={1.8} style={{ color: 'var(--sync-accent)' }} />
              <b className="text-xl leading-none tabular-nums">{fanSpeed}</b>
              <span className="flex gap-1" aria-hidden="true">
                {FAN_STEPS.map((step) => (
                  <span
                    key={step}
                    className="w-3.5 h-1.5"
                    style={{
                      background: step <= fanSpeed ? 'var(--sync-accent)' : 'var(--sync-progress-track)',
                    }}
                  />
                ))}
              </span>
            </span>
            {state.length > 0 && (
              <span className="text-sm font-bold whitespace-nowrap">{state.join(' · ')}</span>
            )}
            <span className="flex gap-3 text-xs font-bold whitespace-nowrap">
              {vents.map(({ label, isOpen }) => (
                <span
                  key={label}
                  style={isOpen ? { color: 'var(--sync-accent)' } : { color: 'var(--sync-ink-muted)', opacity: 0.6 }}
                >
                  {label}
                </span>
              ))}
            </span>
          </span>
          <span className={`${temperatureClass} text-right`}>{temperature(passengerTempC)}</span>
        </>
      )}
    </div>
  );
};
