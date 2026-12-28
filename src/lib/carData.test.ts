import { expect, it } from 'vitest';
import { cabinTempText } from './carData';

it('shows cabin temperatures with halves of a degree', () => {
  expect(cabinTempText(22, true, 'pl')).toBe('22°');
  expect(cabinTempText(24.5, true, 'pl')).toBe('24,5°');
  expect(cabinTempText(24.5, true, 'en')).toBe('24.5°');
  expect(cabinTempText(22, false, 'en')).toBe('72°');
});
