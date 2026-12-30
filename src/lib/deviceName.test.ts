import { expect, it } from 'vitest';
import { shortDeviceName } from './deviceName';

it('leaves only the model of a Samsung', () => {
  expect(shortDeviceName('Galaxy S25 Ultra')).toBe('S25 Ultra');
  expect(shortDeviceName('Samsung Galaxy A54')).toBe('A54');
});

it('keeps other names', () => {
  expect(shortDeviceName('Pixel 9')).toBe('Pixel 9');
  expect(shortDeviceName('Galaxy')).toBe('Galaxy');
});
