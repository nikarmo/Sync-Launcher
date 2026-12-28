import React from 'react';
import { useLauncher } from '../context/LauncherContext';
import { useCarBattery } from '../lib/carData';

export const CarBatteryRow: React.FC = () => {
  const { t, lang } = useLauncher();
  const battery = useCarBattery(lang);

  if (!battery) return null;
  return (
    <div
      className="max-w-2xl mx-auto mb-5 flex items-center justify-between gap-3 text-base font-bold"
      style={{ color: 'var(--sync-ink)' }}
    >
      <span>{t.modals.obd.batteryVoltage}</span>
      <span className="tabular-nums whitespace-nowrap">{battery}</span>
    </div>
  );
};
