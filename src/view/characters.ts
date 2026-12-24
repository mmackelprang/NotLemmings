// How everyone moves and works, whatever the animal. Units match the simulation: a walker is about
// 16 tall, standing on (0, 0) and facing right. The animals themselves are in src/themes.
import { SNEEZE_TICKS, type Dir, type Grunion, type Job } from '../sim/index.ts';

export type Ctx = CanvasRenderingContext2D;
export const INK = '#12263a';

/** How to draw one walker. Anything left out is off. */
export interface Pose {
  state: Grunion['state'];
  /** Drives the movement, in ticks. */
  t: number;
  /** One of the animal's colours, to tell them apart. */
  fin: string;
  dir?: Dir;
  balloon?: boolean;
  /** The balloon is open and carrying it. */
  floating?: boolean;
  suckers?: boolean;
  eager?: boolean;
  /** Ticks until the sneeze, or 0. */
  sneeze?: number;
}

/** What the body is doing, for drawing it. */
export interface Move {
  /** From -1 to 1 and back with every two steps. */
  step: number;
  /** For a tail: `step` while walking, and otherwise 0. */
  sway: number;
  /** Eyes shut, about to sneeze. */
  shut: boolean;
  /** In a bubble. */
  adrift: boolean;
}

/** The parts that differ from one animal to the next. */
export interface Animal {
  colors: readonly string[];
  /** The colour of the legs. */
  leg: (fin: string) => string;
  /** Everything but legs, arms and tools. The feet are near y = 3, and the top of the head near -15. */
  body: (g: Ctx, p: Pose, move: Move) => void;
  /** An arm with its middle at (x, y). */
  arm: (g: Ctx, fin: string, x: number, y: number, turn: number) => void;
  /** The colour of a plank in the hand. */
  plank: string;
  /** What a guard holds up in front, around x = 6.6. */
  shield: (g: Ctx) => void;
}

export function blob(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string, turn = 0): void {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

export function line(g: Ctx, color: string, width: number, ...p: number[]): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}

function spade(g: Ctx, x: number, y: number, turn: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  line(g, '#c98a4b', 1.3, 0, 0, 5.5, 0);
  g.fillStyle = '#ff5f4a';
  g.beginPath();
  g.roundRect(5, -2.4, 5.4, 4.8, [0.8, 2.4, 2.4, 0.8]);
  g.fill();
  g.restore();
}

/** Ticks for a walker to take a step with each foot. */
const STRIDE = 12;
/** How far a planted foot is ahead of the hips as it lands, and behind as it leaves. */
const REACH = STRIDE / 4;

interface Foot {
  x: number;
  /** Below 0 is off the ground. */
  y: number;
  /** Which way the toes tip. */
  turn: number;
}

/**
 * One foot of a walk. For half the time it stands still on the ground, which means it moves back
 * under the body exactly as fast as the body moves forward. Then it swings through.
 */
function stepping(phase: number, reach: number, lift: number): Foot {
  const p = phase - Math.floor(phase);
  if (p < 0.5) return { x: reach * (1 - 4 * p), y: 0, turn: 0 };
  const swing = (p - 0.5) * 2;
  const smooth = swing * swing * (3 - 2 * swing);
  return {
    x: reach * (2 * smooth - 1),
    y: -Math.sin(swing * Math.PI) * lift,
    // Toes down as it leaves, up before it lands
    turn: Math.sin(swing * Math.PI * 2) * 0.35,
  };
}

/** Where the feet are: the far one, then the near one. */
export function feet(p: Pose): readonly [Foot, Foot] {
  const still = (x: number): Foot => ({ x, y: 0, turn: 0 });
  switch (p.state) {
    case 'walk':
      return [stepping(p.t / STRIDE + 0.5, REACH, 2.5), stepping(p.t / STRIDE, REACH, 2.5)];
    case 'tunnel':
    case 'slope': {
      // These move one unit in two ticks, so the feet take twice as long.
      const phase = p.t / (2 * STRIDE);
      return [stepping(phase + 0.5, REACH, 1.2), stepping(phase, REACH, 1.2)];
    }
    case 'climb': {
      const kick = Math.sin(p.t * 0.2) * 1.8;
      return [
        { x: 3.6, y: -2.6 - kick, turn: -1.1 },
        { x: 3.6, y: -2.6 + kick, turn: -1.1 },
      ];
    }
    case 'fall':
    case 'toss':
    case 'lost': {
      const kick = Math.sin(p.t * (p.floating || p.state === 'lost' ? 0.12 : 0.6)) * 1.6;
      return [
        { x: -0.6 - kick, y: -0.6, turn: 0.5 },
        { x: 1 + kick, y: -0.3, turn: 0.5 },
      ];
    }
    case 'dig':
      return [still(-2.8), still(2.6)];
    default:
      return [still(-1.6), still(1.8)];
  }
}

/** A colour like #ff7f5c a third of the way to ink. */
function shaded(color: string): string {
  const part = (c: string, i: number): number => parseInt(c.slice(i, i + 2), 16);
  const mix = [1, 3, 5].map((i) => Math.round((part(color, i) * 2 + part(INK, i)) / 3));
  return `rgb(${mix.join(' ')})`;
}

function leg(g: Ctx, p: Pose, paint: string, foot: Foot, hipX: number, hipY: number, far: boolean): void {
  // The knee bends forward, more as the foot comes closer to the hip.
  const kneeX = (hipX + foot.x) / 2 + 0.9 + Math.max(0, -foot.y) * 0.5;
  const kneeY = (hipY + foot.y) / 2;
  const color = far ? shaded(paint) : paint;
  g.strokeStyle = color;
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(hipX, hipY);
  g.quadraticCurveTo(kneeX, kneeY, foot.x, foot.y - 0.8);
  g.stroke();
  // A webbed foot, flat underneath
  g.save();
  g.translate(foot.x, foot.y);
  g.rotate(foot.turn);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(-1.1, 0);
  g.quadraticCurveTo(-1, -1.7, 0.4, -1.6);
  g.quadraticCurveTo(2.4, -1.3, 3.1, 0);
  g.fill();
  g.restore();
  if (p.suckers) blob(g, foot.x + 0.9, foot.y - 0.2, 1.8, 0.8, '#c77dff', foot.turn);
}

export function figure(g: Ctx, animal: Animal, p: Pose): void {
  g.save();
  g.scale(p.dir ?? 1, 1);
  const s = p.state;
  const step = Math.sin((p.t / STRIDE) * Math.PI * 2);
  const sway = step * (s === 'walk' ? 0.8 : 0);
  const adrift = s === 'lost';
  let lean = 0;
  let bob = 0;
  if (s === 'walk') {
    // Highest as one leg passes the other, lowest with both feet down.
    bob = Math.abs(Math.sin((p.t / STRIDE) * Math.PI * 2)) * 0.7;
    lean = 0.05;
  }
  if (s === 'climb') {
    lean = -0.18;
    bob = Math.abs(Math.sin(p.t * 0.2));
  }
  if (s === 'tunnel') bob = Math.sin(p.t * 0.5) * 0.5;
  if (s === 'dig') bob = Math.abs(Math.sin(p.t * 0.3)) * 1.4;
  if (s === 'slope') lean = 0.25;
  if (s === 'toss') lean = -0.25;
  if (s === 'fall') lean = p.floating ? Math.sin(p.t * 0.1) * 0.12 : 0.1;
  const swell = p.sneeze ? 1 + (1 - p.sneeze / SNEEZE_TICKS) * 0.28 + Math.sin(p.sneeze) * 0.03 : 1;

  if (p.floating) {
    line(g, '#ffffffaa', 0.5, 2, -8, 0, -22);
    blob(g, 0, -29, 6.6, 7.6, '#ffd23f');
    blob(g, -2, -32, 1.7, 2.4, '#ffffff88', 0.5);
    g.fillStyle = '#ffd23f';
    g.beginPath();
    g.moveTo(0, -22);
    g.lineTo(-1.6, -19.8);
    g.lineTo(1.6, -19.8);
    g.fill();
  }
  // The legs reach from the body to the ground, so they do not bob with it.
  const [far, near] = feet(p);
  leg(g, p, animal.leg(p.fin), far, -0.6, -4.6 - bob, true);
  leg(g, p, animal.leg(p.fin), near, 0.7, -4.6 - bob, false);

  // The rest stands on the legs.
  g.translate(0, -bob - 2.6);
  g.rotate(lean);
  g.scale(swell * 0.86, swell * 0.86);

  animal.body(g, p, { step, sway, adrift, shut: (p.sneeze ?? 0) > 0 });

  // An arm, and whatever it is holding
  const flap = (x: number, y: number, turn: number): void => {
    animal.arm(g, p.fin, x, y, turn);
  };
  if (s === 'guard') {
    animal.shield(g);
    flap(3.4, -5, -0.1);
  } else if (s === 'tunnel' || s === 'slope') {
    spade(g, 3, -4.6, Math.sin(p.t * 0.5) * 0.7 + (s === 'slope' ? 0.5 : 0));
    flap(2.4, -4.8, 0.1);
  } else if (s === 'dig') {
    spade(g, 3.4, -5.6, 1.2 + Math.sin(p.t * 0.3) * 0.4);
    flap(2.4, -5, 0.3);
  } else if (s === 'stairs') {
    const lift = Math.abs(Math.sin(p.t * 0.22)) * 3;
    g.fillStyle = animal.plank;
    g.fillRect(3.6, -6 + lift, 7, 2);
    flap(2.8, -5.2 + lift * 0.5, 0.2);
  } else if (s === 'climb') {
    flap(3.8, -6 - step, -0.6);
    blob(g, 5.6, -7 - step, 0.8, 1.2, '#c77dff');
  } else if (s === 'shrug' || s === 'toss' || adrift) {
    flap(3.8, -6.4, -0.8);
    flap(-4, -6.4, 0.8);
  } else {
    flap(0.6, -5 + step * 0.3, 0.7 + step * 0.5);
    if (p.eager) {
      spade(g, 1.4, -4.6, -1.05);
      flap(1, -4.6, 0.3);
    }
  }
  if (p.balloon && !p.floating) {
    line(g, '#ffffff99', 0.4, -3.5, -5, -7.5, -14);
    blob(g, -8, -16, 2.4, 2.8, '#ffd23f');
  }
  g.restore();
}

/** The picture on a job button. */
export function jobIcon(g: Ctx, animal: Animal, job: Job | 'free', fin: string, t: number): void {
  const base = { t, fin };
  if (job === 'balloon') figure(g, animal, { ...base, state: 'fall', floating: true });
  else if (job === 'suckers') figure(g, animal, { ...base, state: 'climb', suckers: true });
  else if (job === 'sneeze') {
    figure(g, animal, { ...base, state: 'walk', t: 0, sneeze: 12 });
    for (const [x, y, r] of [
      [11, -9, 2.4],
      [14, -5, 1.8],
      [11, -2, 1.5],
    ] as const)
      blob(g, x, y, r, r, '#d9f3ff');
  } else if (job === 'free') {
    figure(g, animal, { ...base, state: 'walk' });
    line(g, '#9df0a5', 1.5, 5.5, -14.5, 11, -14.5, 9, -17);
    line(g, '#9df0a5', 1.5, 11, -14.5, 9, -12);
  } else figure(g, animal, { ...base, state: job });
}
