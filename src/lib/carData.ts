import { useEffect, useState } from 'react';

/**
 * 15.5 and 28.5 stand for LO and HI, which the car shows beyond 16 and 28 degrees.
 * Whole degrees keep their ",0", so that the text does not jump with each half of a degree.
 */
export function cabinTempText(celsius: number, metric: boolean, lang: string): string {
  if (celsius <= 15.5) return 'LO';
  if (celsius >= 28.5) return 'HI';
  if (!metric) return `${Math.round((celsius * 9) / 5 + 32)}°`;
  return `${celsius.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}°`;
}

export function useReportsBattery(): boolean {
  const [isReported, setReported] = useState(() => (window.Sync3Android?.getCarBatteryVolts?.() ?? 0) > 0);
  useEffect(() => {
    const onReport = () => setReported(true);
    window.addEventListener('sync3-android-car-battery', onReport);
    return () => window.removeEventListener('sync3-android-car-battery', onReport);
  }, []);
  return isReported;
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
