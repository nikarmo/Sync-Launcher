/** The car on the map: an arrow, flat or solid, seen from the same side as the map around it. */

import type { LauncherSettings } from '../types/launcher';

type Point = [x: number, y: number, z: number];

export type CarArrowLook = LauncherSettings['carArrow'];

interface Shape {
  /** Tip, left, notch, right */
  outline: Point[];
  /** Without it the arrow is a flat sheet lying on the map */
  solid?: { peak: Point; thickness: number; contrast: number };
  fill: string;
  edge: string;
  edgeWidth: number;
  /** Thin light line around a dark edge, for dark maps */
  halo?: string;
}

export const isCarArrow = (look: unknown): look is CarArrowLook =>
  typeof look === 'string' && look in SHAPES;

// x to the right, y ahead, z up
const SHAPES: Record<CarArrowLook, Shape> = {
  flat: {
    outline: [[0, 19, 0], [-14, -15, 0], [0, -8.5, 0], [14, -15, 0]],
    fill: '#1a73e8',
    edge: '#fff',
    edgeWidth: 1.6,
  },
  sharp: {
    outline: [[0, 19, 0], [-14, -15, 0], [0, -6, 0], [14, -15, 0]],
    fill: '#2b98ff',
    edge: '#0a1f44',
    edgeWidth: 1.4,
    halo: '#dce9fb',
  },
  classic: {
    outline: [[0, 19, 0], [-14, -15, 0], [0, -8, 0], [14, -15, 0]],
    solid: { peak: [0, -7, 9], thickness: 4, contrast: 0.5 },
    fill: 'var(--sync-accent,#105dab)',
    edge: '#fff',
    edgeWidth: 1.3,
  },
};

/** Walls first: the roof is above them and may cover them */
function facesOf({ outline, solid }: Shape): Point[][] {
  if (!solid) return [outline];
  const { peak, thickness } = solid;
  const lifted = ([x, y, z]: Point): Point => [x, y, z + thickness];
  const next = (i: number) => outline[(i + 1) % outline.length];
  return [
    ...outline.map((p, i) => [p, next(i), lifted(next(i)), lifted(p)]),
    ...outline.map((p, i) => [lifted(p), lifted(next(i)), peak]),
  ];
}

const LIGHT: Point = [-0.6, 0.1, 0.79];
const VIEW_DISTANCE = 110;
/** Of all arrows, so they do not cover too much of the road */
const SIZE = 0.67;
/** Flat arrows have no walls to add height, so they need more to look as big as the solid one */
const FLAT_STRETCH = 0.66;

export interface ArrowFace {
  points: string;
  /** From -1 (dark) to 1 (light) */
  shade: number;
}

export interface CarArrow {
  /** What touches the road */
  base: string;
  faces: ArrowFace[];
}

/** @param turnDeg where the car points on the screen, clockwise from up */
export function carArrow(
  turnDeg: number,
  pitchDeg: number,
  look: CarArrowLook = 'classic'
): CarArrow {
  const shape = SHAPES[look];
  const turn = (turnDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  // Tilting makes the arrow lower on the screen, so it grows, mostly upwards, to stay easy to see
  const size = SIZE * (1 + 0.35 * Math.sin(pitch));
  const stretch = 1 + (shape.solid ? 0.4 : FLAT_STRETCH) * Math.sin(pitch);

  const turned = ([x, y, z]: Point): Point => {
    return [
      x * Math.cos(turn) + y * Math.sin(turn),
      // On the screen, not along the arrow, or one pointing sideways would be long and thin
      (y * Math.cos(turn) - x * Math.sin(turn)) * stretch,
      z,
    ];
  };
  const project = (point: Point): [number, number] => {
    const [x, y, z] = turned(point);
    const up = y * Math.cos(pitch) + z * Math.sin(pitch);
    const away = y * Math.sin(pitch) - z * Math.cos(pitch);
    const scale = (size * VIEW_DISTANCE) / (VIEW_DISTANCE + away);
    return [x * scale, -up * scale];
  };
  const toPoints = (points: Array<[number, number]>) =>
    points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  const faces: ArrowFace[] = [];
  for (const face of facesOf(shape)) {
    const flat = face.map(project);
    // Counter-clockwise from outside, so faces turned away from us come out reversed
    const area = flat.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = flat[(i + 1) % flat.length];
      return sum + (x * nextY - nextX * y);
    }, 0);
    if (area > -0.5) continue;
    const [a, b, c] = face.map(turned);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const normal = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const lit =
      (normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]) / Math.hypot(...normal);
    faces.push({ points: toPoints(flat), shade: Math.max(-1, Math.min(1, (lit - 0.72) * 1.3)) });
  }
  return { base: toPoints(shape.outline.map(project)), faces };
}

/** Draws into an svg element whose middle is the car's place on the map. */
export function drawCarArrow(
  svg: SVGSVGElement,
  turnDeg: number,
  pitchDeg: number,
  look: CarArrowLook
) {
  svg.innerHTML = carArrowSvg(turnDeg, pitchDeg, look);
}

export function carArrowSvg(turnDeg: number, pitchDeg: number, look: CarArrowLook): string {
  const { fill, edge, edgeWidth, halo, solid } = SHAPES[look];
  const { base, faces } = carArrow(turnDeg, pitchDeg, look);
  const all = faces.map((f) => `<polygon points="${f.points}"/>`).join('');
  const outlined = (colour: string, width: number) =>
    `<g fill="${colour}" stroke="${colour}" stroke-width="${width}" stroke-linejoin="round">${all}</g>`;
  return (
    `<polygon points="${base}" transform="translate(0 ${solid ? 5 : 2.5})" fill="#000" stroke="#000" stroke-width="${edgeWidth + 2}" stroke-linejoin="round" opacity="0.22"/>` +
    (halo ? outlined(halo, edgeWidth + 1.2) : '') +
    outlined(edge, edgeWidth) +
    `<g fill="${fill}">${all}</g>` +
    (solid
      ? faces
          .map(
            ({ points, shade }) =>
              `<polygon points="${points}" fill="${shade > 0 ? '#fff' : '#000'}" fill-opacity="${(Math.abs(shade) * solid.contrast).toFixed(2)}"/>`
          )
          .join('')
      : '')
  );
}
