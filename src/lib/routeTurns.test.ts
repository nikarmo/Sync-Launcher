import { describe, expect, it } from 'vitest';
import { nextVoicePrompt, SILENT_SO_FAR, turnsFromOsrm, upcomingTurn, OsrmStep } from './routeTurns';
import { spokenPrompt } from '../i18n/turnTexts';

const step = (distance: number, type: string, modifier = '', extra: Partial<OsrmStep> & { exit?: number } = {}): OsrmStep => {
  const { exit, ...rest } = extra;
  return { distance, maneuver: { type, modifier, exit }, ...rest };
};
const STEPS = [
  step(1500, 'depart'),
  step(500, 'new name', 'straight', { name: 'Chorzowska' }),
  step(60, 'roundabout', 'right', { exit: 2 }),
  step(700, 'exit roundabout', 'right', { name: 'Korfantego' }),
  step(200, 'turn', 'straight'),
  step(100, 'turn', 'left', { name: 'Sokolska' }),
  step(400, 'turn', 'slight right'),
  step(0, 'arrive', 'right'),
];
const TOTAL = 3460;

function drive(speedMs: number) {
  const turns = turnsFromOsrm(STEPS);
  const heard: string[] = [];
  let state = SILENT_SO_FAR;
  for (let left = TOTAL; left >= 0; left -= speedMs) {
    const answer = nextVoicePrompt(state, turns, left, speedMs);
    state = answer.state;
    if (answer.prompt) heard.push(spokenPrompt(answer.prompt, 'pl', 'metric'));
  }
  return heard;
}

describe('turns from the route', () => {
  it('keeps only real decisions, measured to the destination', () => {
    const turns = turnsFromOsrm(STEPS);
    expect(turns.map((t) => [t.kind, t.atM, t.doneM])).toEqual([
      ['roundabout', 1460, 1400],
      ['turn', 500, 500],
      ['turn', 400, 400],
      ['arrive', 0, 0],
    ]);
    expect(turns[0]).toMatchObject({ exit: 2, place: 'Korfantego' });
    expect(turns[1].place).toBe('Sokolska');
  });
  it('stays with the roundabout until its exit', () => {
    const turns = turnsFromOsrm(STEPS);
    expect(upcomingTurn(turns, 1420)).toBe(0);
    expect(upcomingTurn(turns, 1380)).toBe(1);
    expect(upcomingTurn(turns, 0)).toBe(3);
  });
  it('shows the sign on a motorway exit and ignores a straight ramp', () => {
    const turns = turnsFromOsrm([
      step(10, 'off ramp', 'slight right', { name: 'A4', destinations: 'Katowice, Sosnowiec' }),
      step(10, 'on ramp', 'straight'),
    ]);
    expect(turns).toHaveLength(1);
    expect(turns[0]).toMatchObject({ kind: 'offRamp', side: 'right', place: 'Katowice, Sosnowiec' });
  });
});

describe('voice', () => {
  it('speaks in good time in town, each thing once', () => {
    expect(drive(12)).toEqual([
      'Za 300 metrów na rondzie drugi zjazd.',
      'Na rondzie drugi zjazd.',
      'Za 300 metrów skręć w lewo, a potem lekko w prawo.',
      'Skręć w lewo, a potem lekko w prawo.',
      'Skręć lekko w prawo.',
      'Za 300 metrów dojedziesz do celu.',
      'Jesteś u celu. Cel jest po prawej stronie.',
    ]);
  });
  it('warns earlier on a fast road', () => {
    expect(drive(30)[0]).toBe('Za kilometr na rondzie drugi zjazd.');
  });
});
