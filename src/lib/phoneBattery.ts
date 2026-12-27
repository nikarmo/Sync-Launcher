import { PairedDevice } from '../types/launcher';

/**
 * Over Bluetooth phones usually tell only a level from 0 to 5. Shown as an exact percentage it
 * would disagree with the phone almost all the time, so such a level is given as a range.
 */
export function phoneBatteryText({ battery, batteryIsCoarse }: PairedDevice): string {
  if (battery < 0) return '';
  if (!batteryIsCoarse) return `${battery}%`;
  if (battery <= 0) return '<10%';
  if (battery >= 100) return '>90%';
  return `${battery - 10}–${battery + 10}%`;
}
