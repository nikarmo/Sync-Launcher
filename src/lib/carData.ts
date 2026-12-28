import { useEffect, useState } from 'react';

export function cabinTempText(celsius: number, metric: boolean, lang: string): string {
  if (!metric) return `${Math.round((celsius * 9) / 5 + 32)}°`;
  return `${celsius.toLocaleString(lang, { maximumFractionDigits: 1 })}°`;
}

/** Voltage of the car battery such as "14,1 V"; null until the head unit tells it */
export function useCarBattery(lang: string): string | null {
  const [volts, setVolts] = useState(() => window.Sync3Android?.getCarBatteryVolts?.() ?? 0);
  useEffect(() => {
    const update = (e: Event) => setVolts((e as CustomEvent<number>).detail);
    window.addEventListener('sync3-android-car-battery', update);
    return () => window.removeEventListener('sync3-android-car-battery', update);
  }, []);
  if (!volts) return null;
  const text = volts.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  return `${text} V`;
}
