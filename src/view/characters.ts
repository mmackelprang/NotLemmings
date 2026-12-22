// Characters and props, drawn as shapes for this game. Units match the simulation: a Grunion
// is about 16 tall, standing on (0, 0) and facing right.
import { SNEEZE_TICKS, type Dir, type Grunion, type Job } from '../sim/index.ts';

export type Ctx = CanvasRenderingContext2D;
export const FINS = ['#ff7f5c', '#ffb92e', '#2ec4a6', '#4d8dff', '#ff7fb5', '#9bd14b'];
const INK = '#12263a';

/** How to draw one Grunion. Anything left out is off. */
export interface Pose {
  state: Grunion['state'];
  /** Drives the movement, in ticks. */
  t: number;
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

function blob(g: Ctx, x: number, y: number, rx: number, ry: number, fill: string, turn = 0): void {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

function line(g: Ctx, color: string, width: number, ...p: number[]): void {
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

function leg(g: Ctx, p: Pose, foot: Foot, hipX: number, hipY: number, far: boolean): void {
  // The knee bends forward, more as the foot comes closer to the hip.
  const kneeX = (hipX + foot.x) / 2 + 0.9 + Math.max(0, -foot.y) * 0.5;
  const kneeY = (hipY + foot.y) / 2;
  const color = far ? shaded(p.fin) : p.fin;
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

export function grunion(g: Ctx, p: Pose): void {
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
  leg(g, p, far, -0.6, -4.6 - bob, true);
  leg(g, p, near, 0.7, -4.6 - bob, false);

  // The rest stands on the legs.
  g.translate(0, -bob - 2.6);
  g.rotate(lean);
  g.scale(swell * 0.86, swell * 0.86);

  // A little forked tail behind
  g.fillStyle = p.fin;
  g.beginPath();
  g.moveTo(-0.6, -4.2);
  g.quadraticCurveTo(-3.4, -4.6, -6.6, -5 + sway);
  g.quadraticCurveTo(-5, -3.2 + sway * 0.6, -5.8, -0.9 + sway);
  g.quadraticCurveTo(-3, -1.4, -0.6, -2);
  g.fill();
  // Fin along the back
  g.fillStyle = p.fin;
  g.beginPath();
  g.moveTo(-1.4, -14);
  g.quadraticCurveTo(-7.8, -13.4 + step * 0.3, -6.4, -5.6);
  g.quadraticCurveTo(-5.4, -7, -3, -5);
  g.fill();

  // Silver body: dark back, bright belly, one shining stripe
  const body = (dx: number, rx: number, ry: number, fill: string): void => {
    g.fillStyle = fill;
    g.beginPath();
    g.moveTo(dx, -1.8);
    g.bezierCurveTo(dx - rx * 1.25, -4.5, dx - rx * 1.2, -8 - ry, dx + 0.4, -8.6 - ry);
    g.bezierCurveTo(dx + rx * 1.3, -8.2 - ry, dx + rx * 1.35, -4.5, dx, -1.8);
    g.fill();
  };
  body(0, 4.3, 6.6, '#5f8fae');
  body(0.7, 3.6, 6, '#cfe3ee');
  body(1.4, 2.5, 4.6, '#f7fcff');
  g.strokeStyle = '#8fc3dc';
  g.lineWidth = 0.6;
  for (const y of [-7, -5]) {
    g.beginPath();
    g.arc(-1.4, y, 1.1, -1.2, 1.2);
    g.stroke();
  }

  // Big moonstruck eye and a small round mouth
  const shut = (p.sneeze ?? 0) > 0;
  if (shut) line(g, INK, 0.8, 0.4, -11.6, 2, -10.8, 0.4, -10);
  else {
    blob(g, 1.4, -10.9, 2.1, 2.2, '#fff');
    blob(g, 1.9, -10.9, 1.2, 1.35, INK);
    blob(g, 2.3, -11.5, 0.45, 0.45, '#fff');
  }
  if (adrift || shut) blob(g, 4, -8, 0.9, 1.1, '#e0607a');
  else line(g, '#e0607a', 0.9, 3.4, -7.9, 4.5, -8.2);
  blob(g, 1.3, -8.1, 0.9, 0.55, '#ff9fae99');

  // Side fin, and whatever it is holding
  const flap = (x: number, y: number, turn: number): void => {
    blob(g, x, y, 2.6, 1.3, p.fin, turn);
  };
  if (s === 'guard') {
    g.fillStyle = '#ff7a59';
    g.beginPath();
    g.ellipse(6.6, -6.2, 2.9, 9.2, 0, 0, 7);
    g.fill();
    line(g, '#fff3d6', 0.9, 6.6, -14, 6.6, 1.6);
    flap(3.4, -5, -0.1);
  } else if (s === 'tunnel' || s === 'slope') {
    spade(g, 3, -4.6, Math.sin(p.t * 0.5) * 0.7 + (s === 'slope' ? 0.5 : 0));
    flap(2.4, -4.8, 0.1);
  } else if (s === 'dig') {
    spade(g, 3.4, -5.6, 1.2 + Math.sin(p.t * 0.3) * 0.4);
    flap(2.4, -5, 0.3);
  } else if (s === 'stairs') {
    const lift = Math.abs(Math.sin(p.t * 0.22)) * 3;
    g.fillStyle = '#c98a4b';
    g.fillRect(3.6, -6 + lift, 7, 2);
    flap(2.8, -5.2 + lift * 0.5, 0.2);
  } else if (s === 'climb') {
    flap(3.8, -6 - step, -0.6);
    blob(g, 5.6, -7 - step, 0.8, 1.2, '#c77dff');
  } else if (s === 'shrug' || adrift) {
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
export function jobIcon(g: Ctx, job: Job | 'free', fin: string, t: number): void {
  const base = { t, fin };
  if (job === 'balloon') grunion(g, { ...base, state: 'fall', floating: true });
  else if (job === 'suckers') grunion(g, { ...base, state: 'climb', suckers: true });
  else if (job === 'sneeze') {
    grunion(g, { ...base, state: 'walk', t: 0, sneeze: 12 });
    for (const [x, y, r] of [
      [11, -9, 2.4],
      [14, -5, 1.8],
      [11, -2, 1.5],
    ] as const)
      blob(g, x, y, r, r, '#d9f3ff');
  } else if (job === 'free') {
    grunion(g, { ...base, state: 'walk' });
    line(g, '#9df0a5', 1.5, 5.5, -14.5, 11, -14.5, 9, -17);
    line(g, '#9df0a5', 1.5, 11, -14.5, 9, -12);
  } else grunion(g, { ...base, state: job });
}

/** Home: a glowing tide pool in front of a big scallop shell. */
export function pool(g: Ctx, t: number): void {
  const glow = g.createRadialGradient(0, -14, 2, 0, -14, 54);
  glow.addColorStop(0, '#8ff7e8aa');
  glow.addColorStop(1, '#8ff7e800');
  g.fillStyle = glow;
  g.fillRect(-56, -70, 112, 72);
  for (let i = -3; i <= 3; i++) {
    g.save();
    g.translate(0, -5);
    g.rotate(i * 0.36);
    blob(g, 0, -15, 5.4, 15, i % 2 ? '#ffb7a8' : '#ff9c93');
    line(g, '#ffe2d6', 0.9, 0, -4, 0, -26);
    g.restore();
  }
  blob(g, 0, -5, 22, 5.6, '#1aa6b7');
  blob(g, 0, -5.8, 19.5, 4, '#5ff0df');
  g.strokeStyle = '#e8fffb';
  g.lineWidth = 0.7;
  for (let i = 0; i < 2; i++) {
    const k = (t * 0.012 + i / 2) % 1;
    g.globalAlpha = 1 - k;
    g.beginPath();
    g.ellipse(0, -5.8, 3 + k * 15, 0.7 + k * 3, 0, 0, 7);
    g.stroke();
  }
  g.globalAlpha = 1;
  for (const [x, r, c] of [
    [-22, 5, '#46617c'],
    [-14, 3.6, '#5b7a96'],
    [-6, 3, '#46617c'],
    [5, 3.2, '#5b7a96'],
    [13, 3.8, '#46617c'],
    [21.5, 5.2, '#5b7a96'],
  ] as const)
    blob(g, x, -r * 0.55, r * 1.15, r * 0.8, c);
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.009 + i / 3) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.9;
    g.strokeStyle = '#ffffff';
    g.beginPath();
    g.arc(-7 + i * 7 + Math.sin(k * 8 + i) * 2, -10 - k * 30, 1.2 + k * 1.6, 0, 7);
    g.stroke();
  }
  g.globalAlpha = 1;
}

/** A helpful gull with a bucket of Grunions. The bucket's lip is at y = 0. */
export function gull(g: Ctx, t: number): void {
  g.save();
  g.translate(0, Math.sin(t * 0.08) * 1.4);
  const flap = Math.sin(t * 0.16) * 9;
  for (const k of [-1, 1]) {
    g.fillStyle = k < 0 ? '#c3d3e4' : '#e6eef6';
    g.beginPath();
    g.moveTo(k * 3, -31);
    g.quadraticCurveTo(k * 16, -44 - flap, k * 32, -33 - flap);
    g.quadraticCurveTo(k * 17, -31 - flap * 0.4, k * 4, -24);
    g.fill();
    g.fillStyle = '#34495e';
    g.beginPath();
    g.moveTo(k * 24, -37.6 - flap);
    g.lineTo(k * 32, -33 - flap);
    g.lineTo(k * 23, -32.4 - flap * 0.8);
    g.fill();
  }
  blob(g, 0, -27, 10, 7, '#ffffff');
  blob(g, 9, -33, 5.4, 5.2, '#ffffff');
  g.fillStyle = '#ffb02e';
  g.beginPath();
  g.moveTo(13.6, -34.6);
  g.lineTo(20.5, -31.6);
  g.lineTo(13.4, -30.6);
  g.fill();
  blob(g, 10.6, -34, 1, 1.2, INK);
  line(g, '#ffb02e', 1.3, -2, -20.6, -2, -17);
  line(g, '#ffb02e', 1.3, 3, -20.6, 3, -17);
  g.strokeStyle = '#dfe8f2';
  g.lineWidth = 1.1;
  g.beginPath();
  g.arc(0, -10, 8, Math.PI, 0);
  g.stroke();
  // Bucket, tipped open at the bottom
  g.fillStyle = '#e8483f';
  g.beginPath();
  g.moveTo(-8, -11);
  g.lineTo(8, -11);
  g.lineTo(11, 0);
  g.lineTo(-11, 0);
  g.fill();
  g.fillStyle = '#ffd23f';
  g.beginPath();
  g.moveTo(-9, -7.6);
  g.lineTo(9, -7.6);
  g.lineTo(9.9, -4.4);
  g.lineTo(-9.9, -4.4);
  g.fill();
  blob(g, 0, 0, 11, 1.8, '#8f2430');
  g.restore();
}

export function crab(g: Ctx, t: number, busy: boolean): void {
  g.save();
  const nip = busy ? Math.abs(Math.sin(t * 0.7)) * 0.8 : 0.35 + Math.sin(t * 0.07) * 0.15;
  g.translate(busy ? 0 : Math.sin(t * 0.05) * 1.2, 0);
  for (const k of [-1, 1]) {
    for (const i of [0, 1, 2])
      line(g, '#c23b22', 1.1, k * 4, -4, k * (7.5 + i * 1.6), -5 + i, k * (8 + i * 1.8), 0);
    line(g, '#f0593e', 1.7, k * 5, -6, k * 9.5, -10);
    g.save();
    g.translate(k * 10, -12.5);
    g.scale(k, 1);
    g.fillStyle = '#f0593e';
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 4, -Math.PI / 2 + nip, Math.PI * 1.5 - nip);
    g.fill();
    g.restore();
    line(g, '#f0593e', 1, k * 2.2, -8, k * 2.4, -11.5);
    blob(g, k * 2.4, -12.4, 1.7, 1.8, '#fff');
    blob(g, k * 2.4, -12.2, 0.8, 1, INK);
  }
  blob(g, 0, -5.4, 7.4, 4.8, '#f0593e');
  blob(g, -1.5, -7.2, 3.6, 1.5, '#ff8a6b');
  line(g, INK, 0.7, -1.6, -4, 0, -3.3, 1.6, -4);
  g.restore();
}

export function urchin(g: Ctx, x: number, y: number, r: number, t: number): void {
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 12) * Math.PI,
      d = r * (1.65 + Math.sin(t * 0.05 + i) * 0.1);
    line(g, '#c08bff', 1, x, y, x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  blob(g, x, y, r, r, '#5b2a86');
  blob(g, x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.25, '#8d5bc0');
}
