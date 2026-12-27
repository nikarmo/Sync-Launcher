import { describe, expect, it } from 'vitest';
import { autoUiScale, barHeights, isShortLayout } from './screenScale';

describe('autoUiScale', () => {
  it('gives the same proportions on every head unit resolution', () => {
    expect(autoUiScale(1024, 600)).toBe(135);
    expect(autoUiScale(800, 480)).toBe(105);
  });

  it('stays within sensible limits', () => {
    expect(autoUiScale(833, 385)).toBe(100);
    expect(autoUiScale(1735, 976)).toBe(220);
    expect(autoUiScale(2560, 1440)).toBe(240);
  });
});

describe('isShortLayout', () => {
  it('depends on the room that is left, not on the resolution', () => {
    expect(isShortLayout(600, 135, 'sync')).toBe(true);
    expect(isShortLayout(720, 160, 'sync')).toBe(true);
    expect(isShortLayout(480, 100, 'low')).toBe(true);
    expect(isShortLayout(600, 100, 'low')).toBe(false);
  });
});

describe('barHeights', () => {
  it('follows the screen but never gets too small to touch', () => {
    expect(barHeights('sync', '100vh')).toEqual({
      top: 'max(44px, calc(100vh * 0.128))',
      dock: 'max(56px, calc(100vh * 0.18))',
    });
  });
});
