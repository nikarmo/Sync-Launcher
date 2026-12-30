import { expect, it } from 'vitest';
import { cabinTempText } from './carData';

it('shows cabin temperatures with halves of a degree', () => {
  expect(cabinTempText(22, true, 'pl')).toBe('22,0°');
  expect(cabinTempText(24.5, true, 'pl')).toBe('24,5°');
  expect(cabinTempText(24.5, true, 'en')).toBe('24.5°');
  expect(cabinTempText(22, false, 'en')).toBe('72°');
  expect(cabinTempText(28, true, 'pl')).toBe('28,0°');
  expect(cabinTempText(28.5, true, 'pl')).toBe('HI');
  expect(cabinTempText(15.5, false, 'en')).toBe('LO');
});
