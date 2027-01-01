import { describe, expect, it } from 'vitest';
import { createCarWarnings } from './carWarnings';

type Warnings = ReturnType<typeof createCarWarnings>;
const drive = (car: Warnings, kmh: number, fromSec: number, seconds: number) => {
  for (let s = 0; s <= seconds; s += 5) car.onSpeed(kmh, (fromSec + s) * 1000);
};

describe('car warnings', () => {
  it('tells about a door only while driving', () => {
    const car = createCarWarnings();
    car.setDoors(0x40, 0);
    drive(car, 0, 0, 10);
    expect(car.current()).toBe(null);
    car.onSpeed(30, 15_000);
    expect(car.current()).toBe(null);
    car.onSpeed(30, 16_000);
    expect(car.current()).toBe('door');
    car.setDoors(0, 17_000);
    expect(car.current()).toBe(null);
    car.setDoors(0x08, 18_000);
    expect(car.current()).toBe('trunk');
    drive(car, 0, 20, 10);
    expect(car.current()).toBe(null);
  });

  it('tells about the hood before an open door', () => {
    const car = createCarWarnings();
    car.setDoors(0x44, 0);
    expect(car.current()).toBe(null);
    car.setRolling(true, 1000);
    expect(car.current()).toBe('hood');
    car.setDoors(0x40, 2000);
    expect(car.current()).toBe('door');
    car.setDoors(0x04, 3000);
    expect(car.current()).toBe('hood');
  });

  it('tells about a door at once when the car itself says that it rolls', () => {
    const car = createCarWarnings();
    car.setDoors(0x40, 0);
    car.setRolling(true, 1000);
    expect(car.current()).toBe('door');
    car.setRolling(false, 5000);
    expect(car.current()).toBe(null);
    car.setRolling(true, 9000);
    expect(car.current()).toBe('door');
  });

  it('comes back after a dismissal only when the door is opened again', () => {
    const car = createCarWarnings();
    car.setDoors(0x80, 0);
    drive(car, 30, 0, 10);
    car.dismiss();
    drive(car, 30, 15, 60);
    expect(car.current()).toBe(null);
    car.setDoors(0, 76_000);
    car.setDoors(0x80, 77_000);
    expect(car.current()).toBe('door');
  });

  it('ignores the drop after switching the engine off, as measured in the car', () => {
    const car = createCarWarnings();
    [14.3, 13.6, 12.2, 12.0, 11.8, 11.6, 11.3].forEach((volts, i) => car.setVolts(volts, i * 4000));
    drive(car, 0, 25, 60);
    expect(car.current()).toBe(null);
    car.setVolts(11.8, 90_000);
    drive(car, 0, 95, 600);
    expect(car.current()).toBe(null);
  });

  it('tells about a weak battery until it recovers', () => {
    const car = createCarWarnings();
    car.setVolts(11.3, 0);
    drive(car, 0, 5, 110);
    expect(car.current()).toBe(null);
    drive(car, 0, 120, 0);
    expect(car.current()).toBe('battery');
    car.setVolts(11.7, 125_000);
    expect(car.current()).toBe('battery');
    car.setVolts(14.1, 130_000);
    expect(car.current()).toBe(null);
  });

  it('does not count the time when the head unit was asleep', () => {
    const car = createCarWarnings();
    car.setVolts(11.3, 0);
    drive(car, 0, 8 * 3600, 60);
    expect(car.current()).toBe(null);
  });

  it('tells about a battery that is not charged while driving', () => {
    const car = createCarWarnings();
    car.setVolts(14.2, 0);
    drive(car, 50, 0, 300);
    expect(car.current()).toBe(null);
    car.setVolts(12.2, 301_000);
    drive(car, 50, 305, 50);
    expect(car.current()).toBe(null);
    drive(car, 50, 360, 5);
    expect(car.current()).toBe('charging');
    car.setVolts(13.9, 370_000);
    expect(car.current()).toBe(null);
  });
});
