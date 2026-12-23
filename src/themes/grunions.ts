// The first theme, and the one the game is named after: small silver fish on a moonlit beach.
import { GRUNION_TUNES } from '../audio/grunions.ts';
import { INK, blob, line, type Animal, type Ctx } from '../view/characters.ts';
import { bricks, coral, sand } from '../view/paint.ts';
import { sea, type Light } from '../view/scenery.ts';
import { LEVELS, WORLDS } from '../levels/index.ts';
import type { Theme } from './theme.ts';

const MOON: Light = { color: '#fff3c4', halo: '#fff3c4', marks: '#f0dca0' };

const fish: Animal = {
  colors: ['#ff7f5c', '#ffb92e', '#2ec4a6', '#4d8dff', '#ff7fb5', '#9bd14b'],
  leg: (fin) => fin,
  plank: '#c98a4b',
  arm: (g, fin, x, y, turn) => {
    blob(g, x, y, 2.6, 1.3, fin, turn);
  },
  // A surfboard
  shield: (g) => {
    g.fillStyle = '#ff7a59';
    g.beginPath();
    g.ellipse(6.6, -6.2, 2.9, 9.2, 0, 0, 7);
    g.fill();
    line(g, '#fff3d6', 0.9, 6.6, -14, 6.6, 1.6);
  },
  body: (g, p, { step, sway, shut, adrift }) => {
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
    if (shut) line(g, INK, 0.8, 0.4, -11.6, 2, -10.8, 0.4, -10);
    else {
      blob(g, 1.4, -10.9, 2.1, 2.2, '#fff');
      blob(g, 1.9, -10.9, 1.2, 1.35, INK);
      blob(g, 2.3, -11.5, 0.45, 0.45, '#fff');
    }
    if (adrift || shut) blob(g, 4, -8, 0.9, 1.1, '#e0607a');
    else line(g, '#e0607a', 0.9, 3.4, -7.9, 4.5, -8.2);
    blob(g, 1.3, -8.1, 0.9, 0.55, '#ff9fae99');
  },
};

/** Home: a glowing tide pool in front of a big scallop shell. */
function pool(g: Ctx, t: number): void {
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
function gull(g: Ctx, t: number): void {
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

function crab(g: Ctx, t: number, busy: boolean): void {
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

function urchin(g: Ctx, x: number, y: number, r: number, t: number): void {
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i / 12) * Math.PI,
      d = r * (1.65 + Math.sin(t * 0.05 + i) * 0.1);
    line(g, '#c08bff', 1, x, y, x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  blob(g, x, y, r, r, '#5b2a86');
  blob(g, x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.25, '#8d5bc0');
}

/** Sea fans and tubes, for the Coral Caves. */
function seaFans(g: Ctx, i: number): void {
  if (i % 2) {
    for (const [x, y, r] of [
      [-0.2, 0.62, 0.075],
      [0, 0.95, 0.09],
      [0.2, 0.74, 0.08],
    ] as const) {
      g.beginPath();
      g.roundRect(x - r, -y, r * 2, y + 0.1, [r * 0.7, r * 0.7, 0, 0]);
      g.fill();
    }
    return;
  }
  g.lineCap = 'round';
  for (let k = -3; k <= 3; k++) {
    const lean = k * 0.27;
    g.lineWidth = 0.09 - Math.abs(k) * 0.009;
    g.beginPath();
    g.moveTo(0, 0.1);
    g.quadraticCurveTo(lean * 0.2, -0.45, Math.sin(lean) * 0.8, -Math.cos(lean) * 0.95);
    g.stroke();
  }
}

/** Sandcastle towers with little flags, for Sandcastle Bay. */
function castles(g: Ctx, i: number): void {
  const tower = (x: number, half: number, high: number): void => {
    g.fillRect(x - half, -high, half * 2, high + 0.1);
    for (const k of [-1, 0, 1])
      g.fillRect(x + k * half * 0.92 - half * 0.28, -high - 0.07, half * 0.56, 0.08);
  };
  const flip = i % 2 ? -1 : 1;
  g.fillRect(-0.42, -0.34, 0.84, 0.44);
  tower(-0.42 * flip, 0.13, 0.56);
  tower(0.42 * flip, 0.12, 0.46);
  tower(0.02, 0.17, 0.78);
  g.fillRect(0.01, -1.12, 0.022, 0.3);
  g.beginPath();
  g.moveTo(0.03, -1.12);
  g.lineTo(0.25, -1.05);
  g.lineTo(0.03, -0.98);
  g.fill();
}

export const GRUNIONS: Theme = {
  id: 'grunions',
  animal: fish,
  home: pool,
  carrier: gull,
  grabber: crab,
  spike: urchin,
  splash: ['#8ff7e8', '#ffffff', '#5ff0df'],
  prick: ['#c08bff', '#ffffff'],
  planks: ['#c98a4b', '#b5763a', '#d79c5f'],
  looks: [
    {
      sky: ['#0b2545', '#2a7f95'],
      later: ['#6a7fd0', '#ffc08a'],
      light: MOON,
      stars: 'fade',
      far: sea,
      hills: ['#1a5a73', '#17506a', '#123f58'],
      rim: '#ffeec4',
      paint: sand,
    },
    {
      sky: ['#0a1f4d', '#6a5fc0'],
      later: ['#6a7fd0', '#ffc08a'],
      light: MOON,
      stars: 'fade',
      far: sea,
      hills: ['#30408c', '#29357a', '#212a66'],
      rim: '#ffc9bd',
      paint: coral,
      skyline: seaFans,
    },
    {
      sky: ['#14213d', '#d9777f'],
      later: ['#6a7fd0', '#ffc08a'],
      light: MOON,
      stars: 'fade',
      far: sea,
      hills: ['#4e3f6b', '#43355f', '#372b52'],
      rim: '#fff3cf',
      paint: bricks,
      skyline: castles,
    },
  ],
  tunes: GRUNION_TUNES,
  words: {
    title: 'Grunion Run',
    one: 'Grunion',
    many: 'Grunions',
    tagline: 'Little fish, big moon, long walk. Help them back to the water.',
    place: 'The beach',
    home: 'the tide pool',
    cheer: 'Splash!',
    stairs: 'Lays twelve driftwood planks as a staircase',
    guard: 'Holds up a surfboard and turns everyone back',
    worlds: WORLDS,
    levels: LEVELS.map(({ name, tip }) => ({ name, tip })),
  },
};
