import { expect, it } from 'vitest';
import { findContactByPhone } from './contacts';

const anna = { id: '1', name: 'Anna', phone: '+48 600 700 800', label: '', favorite: false };

it('matches numbers regardless of country code and formatting', () => {
  expect(findContactByPhone([anna], '600700800')).toBe(anna);
  expect(findContactByPhone([anna], '0048600700800')).toBe(anna);
  expect(findContactByPhone([anna], '600700801')).toBeUndefined();
  expect(findContactByPhone([anna], '')).toBeUndefined();
});
