/** The car on the map: a solid arrow, seen from the same side as the map around it. */

type Point = [x: number, y: number, z: number];

// x to the right, y ahead, z up
const TIP: Point = [0, 19, 0];
const LEFT: Point = [-14, -15, 0];
const NOTCH: Point = [0, -8, 0];
const RIGHT: Point = [14, -15, 0];
const PEAK: Point = [0, -7, 9];
const THICKNESS = 4;

const lifted = ([x, y, z]: Point): Point => [x, y, z + THICKNESS];
const wall = (a: Point, b: Point): Point[] => [a, b, lifted(b), lifted(a)];
const roof = (a: Point, b: Point): Point[] => [lifted(a), lifted(b), PEAK];

const OUTLINE: Point[] = [TIP, LEFT, NOTCH, RIGHT];
/** Walls first: the roof is above them and may cover them */
const FACES: Point[][] = [
  ...OUTLINE.map((p, i) => wall(p, OUTLINE[(i + 1) % 4])),
  ...OUTLINE.map((p, i) => roof(p, OUTLINE[(i + 1) % 4])),
];

const LIGHT: Point = [-0.6, 0.1, 0.79];
const VIEW_DISTANCE = 110;

export interface ArrowFace {
  points: string;
  /** From -1 (dark) to 1 (light) */
  shade: number;
}

export interface CarArrow {
  shadow: string;
  faces: ArrowFace[];
}

/** @param turnDeg where the car points on the screen, clockwise from up */
export function carArrow(turnDeg: number, pitchDeg: number): CarArrow {
  const turn = (turnDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;
  // Tilting makes the arrow lower, so it grows, mostly in length, to stay easy to see
  const size = 1 + 0.35 * Math.sin(pitch);
  const stretch = 1 + 0.4 * Math.sin(pitch);

  const turned = ([x, y, z]: Point): Point => {
    const ahead = y * stretch;
    return [
      x * Math.cos(turn) + ahead * Math.sin(turn),
      ahead * Math.cos(turn) - x * Math.sin(turn),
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
  for (const face of FACES) {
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
  return { shadow: toPoints(OUTLINE.map(project)), faces };
}

/** Draws into an svg element whose middle is the car's place on the map. */
export function drawCarArrow(svg: SVGSVGElement, turnDeg: number, pitchDeg: number) {
  const { shadow, faces } = carArrow(turnDeg, pitchDeg);
  const all = faces.map((f) => `<polygon points="${f.points}"/>`).join('');
  svg.innerHTML =
    `<polygon points="${shadow}" transform="translate(0 5)" fill="#000" stroke="#000" stroke-width="7" stroke-linejoin="round" opacity="0.22"/>` +
    `<g fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round">${all}</g>` +
    `<g fill="var(--sync-accent,#105dab)">${all}</g>` +
    faces
      .map(
        ({ points, shade }) =>
          `<polygon points="${points}" fill="${shade > 0 ? '#fff' : '#000'}" fill-opacity="${(Math.abs(shade) * 0.5).toFixed(2)}"/>`
      )
      .join('');
}
