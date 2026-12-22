// Characters and props, drawn as shapes for this game. Units match the simulation: a Grunion
// is about 15 tall, standing on (0, 0) and facing right.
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

export function grunion(g: Ctx, p: Pose): void {
  g.save();
  g.scale(p.dir ?? 1, 1);
  const s = p.state;
  const step = Math.sin(p.t * 0.42);
  const adrift = s === 'lost';
  let lean = 0;
  let bob = 0;
  if (s === 'walk') {
    bob = Math.abs(step) * 0.9;
    lean = step * 0.07;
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
  g.rotate(lean);
  g.translate(0, -bob);
  g.scale(swell, swell);

  // The tail is a pair of flippers that they waddle on.
  const swing =
    s === 'walk'
      ? step * 2.4
      : s === 'fall'
        ? Math.sin(p.t * 0.6) * 1.4
        : s === 'climb'
          ? Math.sin(p.t * 0.2) * 2
          : 0;
  for (const k of [-1, 1]) {
    g.fillStyle = p.fin;
    g.beginPath();
    g.moveTo(0, -3.4);
    g.quadraticCurveTo(k * 1.5 + k * swing, -2.4, k * 4.6 + k * swing * 0.6, bob);
    g.quadraticCurveTo(k * 1.8 + k * swing, -0.4 + bob, 0, -1.4);
    g.fill();
    if (p.suckers) blob(g, k * 3.4 + k * swing * 0.6, -0.5 + bob, 1.5, 0.9, '#c77dff');
  }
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
    g.ellipse(6.6, -7.4, 2.7, 8, 0, 0, 7);
    g.fill();
    line(g, '#fff3d6', 0.9, 6.6, -14, 6.6, -1);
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
