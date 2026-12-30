import { describe, expect, it } from 'vitest';
import { createHeadlightsWatch } from './headlights';

const drive = (watch: ReturnType<typeof createHeadlightsWatch>, kmh: number, from: number, fixes = 3) => {
  for (let i = 0; i < fixes; i++) watch.onSpeed(kmh, from + i * 1000);
};

describe('headlights reminder', () => {
  it('appears above the chosen speed without lights and goes away with them', () => {
    const watch = createHeadlightsWatch();
    watch.setLights(false);
    drive(watch, 10, 0);
    expect(watch.isReminding()).toBe(false);
    watch.setSpeed(20);
    drive(watch, 20, 2500);
    expect(watch.isReminding()).toBe(false);
    drive(watch, 21, 5000);
    expect(watch.isReminding()).toBe(true);
    drive(watch, 0, 10000);
    expect(watch.isReminding()).toBe(true);
    watch.setLights(true);
    expect(watch.isReminding()).toBe(false);
  });

  it('stays quiet with lights on, in cars that do not report them and after a single odd position', () => {
    const watch = createHeadlightsWatch();
    drive(watch, 50, 0);
    expect(watch.isReminding()).toBe(false);
    watch.setLights(true);
    drive(watch, 50, 5000);
    expect(watch.isReminding()).toBe(false);
    drive(watch, 0, 10000);
    watch.setLights(false);
    drive(watch, 50, 15000, 1);
    drive(watch, 0, 16000);
    expect(watch.isReminding()).toBe(false);
  });

  it('comes back after a dismissal only in the next drive or after the lights were used', () => {
    const watch = createHeadlightsWatch();
    watch.setLights(false);
    drive(watch, 50, 0);
    watch.dismiss();
    drive(watch, 0, 5000, 60);
    drive(watch, 50, 70000);
    expect(watch.isReminding()).toBe(false);
    drive(watch, 50, 500000);
    expect(watch.isReminding()).toBe(true);
    watch.dismiss();
    watch.setLights(true);
    watch.setLights(false);
    drive(watch, 50, 510000);
    expect(watch.isReminding()).toBe(true);
  });
});
