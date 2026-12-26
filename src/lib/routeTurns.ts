export type TurnKind = 'turn' | 'fork' | 'offRamp' | 'onRamp' | 'roundabout' | 'uturn' | 'arrive';
export type TurnSide = 'left' | 'right' | 'straight';

export interface Turn {
  kind: TurnKind;
  side: TurnSide;
  sharpness: 'slight' | 'normal' | 'sharp';
  /** Which exit of the roundabout to take */
  exit?: number;
  /** Street or direction sign after the turn */
  place: string;
  /** Metres from the turn to the destination */
  atM: number;
  /** The same for the spot where the turn is over; further on only for roundabouts */
  doneM: number;
}

export interface OsrmStep {
  distance?: number;
  name?: string;
  ref?: string;
  destinations?: string;
  maneuver?: { type?: string; modifier?: string; exit?: number };
}

const KINDS: Record<string, TurnKind> = {
  turn: 'turn',
  continue: 'turn',
  'end of road': 'turn',
  fork: 'fork',
  'off ramp': 'offRamp',
  'on ramp': 'onRamp',
  roundabout: 'roundabout',
  rotary: 'roundabout',
  'roundabout turn': 'roundabout',
  arrive: 'arrive',
};

/** Keeps only the places where the driver has something to do. */
export function turnsFromOsrm(steps: OsrmStep[]): Turn[] {
  const turns: Turn[] = [];
  let left = steps.reduce((sum, step) => sum + (step.distance ?? 0), 0);
  for (const step of steps) {
    const { type = '', modifier = '', exit } = step.maneuver ?? {};
    const atM = left;
    left -= step.distance ?? 0;

    if (type === 'exit roundabout' || type === 'exit rotary') {
      const last = turns[turns.length - 1];
      if (last?.kind === 'roundabout') {
        last.doneM = atM;
        last.place = step.name || step.ref || step.destinations || last.place;
      }
      continue;
    }
    let kind = KINDS[type];
    if (!kind) continue;
    const side = modifier.includes('left') ? 'left' : modifier.includes('right') ? 'right' : 'straight';
    if (modifier === 'uturn' && kind === 'turn') kind = 'uturn';
    const isStraightOn = side === 'straight' && ['turn', 'onRamp', 'offRamp'].includes(kind);
    if (isStraightOn) continue;

    turns.push({
      kind,
      side,
      sharpness: modifier.startsWith('slight') ? 'slight' : modifier.startsWith('sharp') ? 'sharp' : 'normal',
      ...(kind === 'roundabout' && exit ? { exit } : {}),
      place: (kind.endsWith('Ramp') && step.destinations) || step.name || step.ref || step.destinations || '',
      atM,
      doneM: atM,
    });
  }
  return turns;
}

/** GPS places the car a little behind or ahead, so a turn counts as done just after it. */
const PASSED_M = 15;

/** Index of the turn the car is heading for, or -1. */
export function upcomingTurn(turns: Turn[], remainingM: number): number {
  return turns.findIndex((turn) => turn.kind === 'arrive' || remainingM > turn.doneM - PASSED_M);
}

export interface VoiceState {
  /** The turn already spoken about, by its `atM` */
  turnAtM: number | null;
  /** 0 nothing, 1 from about a kilometre, 2 from 300 m, 3 at the turn */
  said: 0 | 1 | 2 | 3;
}

export interface VoicePrompt {
  turn: Turn;
  /** null = right now */
  distanceM: number | null;
  /** Another turn follows at once */
  then: Turn | null;
}

export const SILENT_SO_FAR: VoiceState = { turnAtM: null, said: 0 };

const FAR_M = 1000;
const FAR_MIN_M = 600;
const NEAR_M = 300;
const FAST_MS = 70 / 3.6;
const ARRIVE_NOW_M = 40;
const FOLLOWS_AT_ONCE_M = 150;

/** What to say at this moment, if anything. Each turn is announced at most three times. */
export function nextVoicePrompt(
  state: VoiceState,
  turns: Turn[],
  remainingM: number,
  speedMs: number
): { state: VoiceState; prompt: VoicePrompt | null } {
  const index = upcomingTurn(turns, remainingM);
  if (index < 0) return { state, prompt: null };
  const turn = turns[index];
  const said = state.turnAtM === turn.atM ? state.said : 0;
  const away = Math.max(0, remainingM - turn.atM);
  // About five seconds before the turn
  const nowM = turn.kind === 'arrive' ? ARRIVE_NOW_M : Math.min(130, Math.max(35, speedMs * 5 + 10));

  let due: VoiceState['said'] = 0;
  // Two messages close together would talk over each other
  if (away <= (said >= 2 || turn.kind === 'arrive' ? nowM : nowM + 60)) due = 3;
  else if (away <= NEAR_M) due = 2;
  else if (away <= FAR_M && away >= FAR_MIN_M && speedMs >= FAST_MS) due = 1;

  if (due <= said) return { state: { turnAtM: turn.atM, said }, prompt: null };
  const next = turns[index + 1];
  const follows = next && next.kind !== 'arrive' && turn.doneM - next.atM <= FOLLOWS_AT_ONCE_M;
  return {
    state: { turnAtM: turn.atM, said: due },
    prompt: { turn, distanceM: due === 3 ? null : away, then: due > 1 && follows ? next : null },
  };
}
