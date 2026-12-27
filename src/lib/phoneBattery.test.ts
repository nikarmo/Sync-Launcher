import { expect, it } from 'vitest';
import { PairedDevice } from '../types/launcher';
import { phoneBatteryText } from './phoneBattery';

const phone = (battery: number, batteryIsCoarse?: boolean) =>
  phoneBatteryText({ battery, batteryIsCoarse } as PairedDevice);

it('gives a range when the phone tells only one of six levels', () => {
  expect(phone(40, true)).toBe('30–50%');
  expect(phone(100, true)).toBe('>90%');
  expect(phone(0, true)).toBe('<10%');
});

it('keeps exact percentages and leaves out an unknown level', () => {
  expect(phone(43)).toBe('43%');
  expect(phone(-1, true)).toBe('');
});
