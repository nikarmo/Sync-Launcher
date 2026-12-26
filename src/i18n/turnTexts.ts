import type { Turn, VoicePrompt } from '../lib/routeTurns';
import type { AppLanguage } from '../types/launcher';

type Units = 'metric' | 'imperial';

const FEET_PER_M = 3.28084;
const EXITS_PL = ['pierwszy', 'drugi', 'trzeci', 'czwarty', 'piąty', 'szósty', 'siódmy', 'ósmy'];
const EXITS_EN = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];

const sidePl = (turn: Turn) =>
  turn.side === 'left' ? 'w lewo' : turn.side === 'right' ? 'w prawo' : 'prosto';

function commandPl(turn: Turn): string {
  const hand = turn.side === 'left' ? 'lewej' : 'prawej';
  switch (turn.kind) {
    case 'roundabout': {
      const exit = turn.exit && EXITS_PL[turn.exit - 1];
      return exit ? `na rondzie ${exit} zjazd` : `na rondzie ${sidePl(turn)}`;
    }
    case 'uturn':
      return 'zawróć';
    case 'fork':
      return turn.side === 'straight' ? 'jedź prosto' : `trzymaj się ${hand} strony`;
    case 'offRamp':
      return `zjedź ${sidePl(turn)}`;
    case 'onRamp':
      return `wjedź na drogę ${sidePl(turn)}`;
    case 'arrive':
      return 'dojedziesz do celu';
    case 'turn':
      return turn.sharpness === 'normal'
        ? `skręć ${sidePl(turn)}`
        : `skręć ${turn.sharpness === 'slight' ? 'lekko' : 'ostro'} ${sidePl(turn)}`;
  }
}

function commandEn(turn: Turn): string {
  switch (turn.kind) {
    case 'roundabout': {
      const exit = turn.exit && EXITS_EN[turn.exit - 1];
      if (exit) return `at the roundabout take the ${exit} exit`;
      return turn.side === 'straight'
        ? 'at the roundabout go straight on'
        : `at the roundabout turn ${turn.side}`;
    }
    case 'uturn':
      return 'make a U-turn';
    case 'fork':
      return turn.side === 'straight' ? 'go straight on' : `keep ${turn.side}`;
    case 'offRamp':
      return `take the exit on the ${turn.side}`;
    case 'onRamp':
      return `take the ramp on the ${turn.side}`;
    case 'arrive':
      return 'you will reach your destination';
    case 'turn':
      return turn.sharpness === 'normal'
        ? `turn ${turn.side}`
        : `turn ${turn.sharpness === 'slight' ? 'slightly' : 'sharply'} ${turn.side}`;
  }
}

function spokenDistance(meters: number, lang: AppLanguage, units: Units): string {
  const pl = lang === 'pl';
  if (units === 'imperial') {
    if (meters >= 600) return pl ? 'za pół mili' : 'in half a mile';
    const feet = Math.max(100, Math.round((meters * FEET_PER_M) / 100) * 100);
    return pl ? `za ${feet} stóp` : `in ${feet} feet`;
  }
  if (meters >= 950) return pl ? 'za kilometr' : 'in one kilometre';
  const step = meters >= 400 ? 100 : 50;
  const rounded = Math.max(step, Math.round(meters / step) * step);
  return pl ? `za ${rounded} metrów` : `in ${rounded} metres`;
}

const sentence = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}.`;

export function spokenPrompt(prompt: VoicePrompt, lang: AppLanguage, units: Units): string {
  const { turn, distanceM, then } = prompt;
  const pl = lang === 'pl';
  if (turn.kind === 'arrive' && distanceM === null) {
    if (turn.side === 'straight') return pl ? 'Jesteś u celu.' : 'You have arrived.';
    return pl
      ? `Jesteś u celu. Cel jest po ${turn.side === 'left' ? 'lewej' : 'prawej'} stronie.`
      : `You have arrived. Your destination is on the ${turn.side}.`;
  }
  const command = pl ? commandPl : commandEn;
  const parts = [distanceM === null ? '' : spokenDistance(distanceM, lang, units), command(turn)];
  // "Skręć w prawo, a potem w lewo"
  const verb = pl ? 'skręć ' : 'turn ';
  const second = then ? command(then) : '';
  const shortened =
    command(turn).startsWith(verb) && second.startsWith(verb) ? second.slice(verb.length) : second;
  const after = second ? `${pl ? ', a potem' : ', then'} ${shortened}` : '';
  return sentence(parts.filter(Boolean).join(' ') + after);
}

/** Short text next to the arrow. */
export function shownTurn(turn: Turn, lang: AppLanguage): string {
  const pl = lang === 'pl';
  if (turn.kind === 'arrive') return pl ? 'Cel podróży' : 'Destination';
  if (turn.kind === 'roundabout' && turn.exit) {
    return pl ? `Rondo, ${turn.exit}. zjazd` : `Roundabout, exit ${turn.exit}`;
  }
  return sentence(pl ? commandPl(turn) : commandEn(turn)).slice(0, -1);
}

export function shownTurnDistance(meters: number, lang: AppLanguage, units: Units): string {
  if (meters < 20) return lang === 'pl' ? 'Teraz' : 'Now';
  if (units === 'imperial') {
    if (meters >= 300) return `${(meters / 1609.344).toFixed(1)} mi`;
    return `${Math.round((meters * FEET_PER_M) / 50) * 50} ft`;
  }
  if (meters >= 995) return `${(meters / 1000).toFixed(meters < 9950 ? 1 : 0)} km`;
  return `${Math.round(meters / 10) * 10} m`;
}
