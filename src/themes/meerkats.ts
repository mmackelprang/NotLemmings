// Meerkats in dry, open country, from afternoon to starlight. All drawn for this game.
import { MEERKAT_TUNES } from '../audio/meerkats.ts';
import { HEIGHT } from '../sim/index.ts';
import { INK, blob, line, type Animal, type Ctx } from '../view/characters.ts';
import { noise } from '../view/paint.ts';
import { tussock } from '../view/entrances.ts';
import { blades, clumps, mixed, stalks, stones, strands, teeth } from '../view/growth.ts';
import { plain, type Light } from '../view/scenery.ts';
import { clay, strata } from '../view/materials.ts';
import { bottleTrees, buttes } from '../view/skylines.ts';
import { windHole } from '../view/vents.ts';
import { MEERKAT_SCENES } from './scenes.ts';
import type { Theme } from './theme.ts';

const SUN: Light = { color: '#ffe9a0', halo: '#ffe08a', sets: '#ff7a3d' };
const [FUR, PALE, DARK] = ['#d9a566', '#fbe8c6', '#5a3b2a'];

const meerkat: Animal = {
  colors: ['#ff6b57', '#ffd23f', '#22c7a9', '#4f95ff', '#ff7fb8', '#a4dd4c'],
  leg: () => '#c98f52',
  plank: '#e3b982',
  // A thin arm with a dark paw
  arm: (g, _fin, x, y, turn) => {
    blob(g, x, y, 2.7, 1.05, '#c98f52', turn);
    blob(g, x + Math.cos(turn) * 2.1, y + Math.sin(turn) * 2.1, 0.95, 0.9, DARK);
  },
  // A tall flat stone
  shield: (g) => {
    g.fillStyle = '#e9e0ee';
    g.strokeStyle = '#4d3f59';
    g.lineWidth = 0.9;
    g.beginPath();
    g.roundRect(4, -15.4, 5.8, 18.4, [3.4, 2.4, 1.2, 1.6]);
    g.fill();
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(4.7, -14.4, 2, 16.4, 1);
    g.fill();
    line(g, '#6c5d78', 0.6, 8, -10, 8.8, -7, 7.8, -4.6);
  },
  body: (g, p, { step, sway, shut, adrift }) => {
    // A long tail with a dark tip
    g.lineCap = 'round';
    g.strokeStyle = FUR;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(-1.6, -2.6);
    g.quadraticCurveTo(-6, -1 + sway, -7.6, -5.4 + sway);
    g.stroke();
    line(g, DARK, 1.6, -7.4, -4.8 + sway, -7.9, -6.8 + sway);

    // Long and upright, with stripes across the back
    blob(g, -0.1, -5.6, 3.5, 5, FUR);
    blob(g, 1.1, -5, 2.3, 4.1, PALE);
    for (const y of [-7.2, -5.2, -3.2]) line(g, '#a9743f', 0.8, -3, y, -1.4, y + 0.5);

    // The head, with a pointed nose and dark patches round the eyes
    blob(g, -1.5, -14, 1.2, 1.3, DARK);
    blob(g, 0.9, -12.8, 3.5, 2.9, FUR);
    blob(g, 3.7, -11.9, 2.2, 1.4, PALE, 0.1);
    blob(g, 5.6, -12.3, 0.85, 0.75, INK);
    blob(g, 1.9, -13.2, 2, 1.8, DARK, -0.25);
    if (shut) line(g, '#fff', 0.8, 1, -14, 2.8, -13.2, 1, -12.5);
    else {
      blob(g, 2.1, -13.3, 1.25, 1.3, '#fff');
      blob(g, 2.4, -13.3, 0.8, 0.95, INK);
      blob(g, 2.7, -13.7, 0.32, 0.32, '#fff');
    }
    if (adrift || shut) blob(g, 4, -10.6, 0.8, 0.8, '#c9566a');

    // A bright scarf that flies out behind
    g.fillStyle = p.fin;
    g.beginPath();
    g.moveTo(-1.6, -9.9);
    g.quadraticCurveTo(-5, -11 + step * 0.5, -8.4, -9.4 + step);
    g.lineTo(-7.4, -7.6 + step * 0.8);
    g.quadraticCurveTo(-4.4, -8.4 + step * 0.4, -1.6, -7.8);
    g.fill();
    g.beginPath();
    g.roundRect(-3, -10.4, 6.4, 3, 1.5);
    g.fill();
    line(g, '#ffffff88', 0.6, -2, -9.6, 2.4, -9.6);
  },
};

/** Home: a burrow in a warm mound, with a light on inside. */
function burrow(g: Ctx, t: number): void {
  const glow = g.createRadialGradient(0, -12, 2, 0, -12, 50);
  glow.addColorStop(0, '#ffd98aa8');
  glow.addColorStop(1, '#ffd98a00');
  g.fillStyle = glow;
  g.fillRect(-52, -64, 104, 66);
  // Tufts of dry grass behind
  for (const [x, lean] of [
    [-19, -0.4],
    [-15, -0.1],
    [16, 0.15],
    [20, 0.45],
  ])
    for (const k of [-1, 0, 1]) {
      const sway = Math.sin(t * 0.03 + x) * 0.6;
      line(
        g,
        k ? '#c9b04e' : '#e6cf6c',
        1.2,
        x,
        -5,
        x + (lean + k * 0.22) * 16 + sway,
        -19 + Math.abs(k) * 3,
      );
    }
  g.fillStyle = '#b0623c';
  g.beginPath();
  g.moveTo(-26, 0);
  g.bezierCurveTo(-21, -13, -15, -30, 0, -30);
  g.bezierCurveTo(15, -30, 21, -13, 26, 0);
  g.fill();
  g.fillStyle = '#dd9a66';
  g.beginPath();
  g.moveTo(-23, 0);
  g.bezierCurveTo(-19, -11, -15, -27.5, -3, -27.5);
  g.bezierCurveTo(6, -27.5, 13, -14, 14, 0);
  g.fill();
  for (const [x, y, r] of [
    [-16, -7, 1.3],
    [-11, -17, 1.1],
    [15, -12, 1.4],
    [9, -24, 1],
    [19, -4, 1.1],
  ])
    blob(g, x, y, r * 1.4, r, '#8a472b');
  // The door, with grass hanging over it
  const door = (grow: number, color: string): void => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(-11 - grow, 0);
    g.lineTo(-11 - grow, -9);
    g.arc(0, -9, 11 + grow, Math.PI, 0);
    g.lineTo(11 + grow, 0);
    g.fill();
  };
  door(0, '#3a1c22');
  const light = g.createRadialGradient(0, -5, 1, 0, -5, 12);
  light.addColorStop(0, '#ffe9a0');
  light.addColorStop(0.6, '#ffb052');
  light.addColorStop(1, '#ffb05200');
  door(-1.5, '#7a3428');
  g.fillStyle = light;
  g.beginPath();
  g.arc(0, -5, 9.5, Math.PI * 0.82, Math.PI * 0.18);
  g.fill();
  g.strokeStyle = '#8a472b';
  g.lineWidth = 2.6;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-12, -0.6);
  g.lineTo(-12, -9);
  g.arc(0, -9, 12, Math.PI, 0);
  g.lineTo(12, -0.6);
  g.stroke();
  for (let i = 0; i < 9; i++) {
    const x = -10 + i * 2.5;
    const y = -9 - Math.sqrt(Math.max(0, 196 - x * x));
    line(g, i % 2 ? '#8fae4a' : '#b9cf62', 1.3, x, y, x * 1.12, y + 4 + (i % 3) * 1.4);
    line(g, '#a3c050', 1.1, x, y, x * 1.2 + 1, y - 3 - (i % 2));
  }
}

/** A scorpion with big nippers and a tail curled over its back. */
function scorpion(g: Ctx, t: number, busy: boolean): void {
  g.save();
  const nip = busy ? Math.abs(Math.sin(t * 0.7)) * 0.8 : 0.35 + Math.sin(t * 0.07) * 0.15;
  const [shell, dark, shine] = ['#ff9440', '#c9552b', '#ffd08a'];
  g.translate(busy ? 0 : Math.sin(t * 0.05) * 1.2, 0);
  const tail = Math.sin(t * 0.06) * 1.2;
  for (let i = 0; i < 6; i++) {
    const a = 0.2 + i * 0.5;
    blob(
      g,
      1 + Math.sin(a) * 6 + tail * i * 0.12,
      -8 - i * 2.1,
      2.5 - i * 0.2,
      2.1 - i * 0.14,
      i % 2 ? dark : shell,
    );
  }
  g.fillStyle = '#7d2a4e';
  g.beginPath();
  g.moveTo(3 + tail * 0.7, -21.6);
  g.quadraticCurveTo(0 + tail * 0.7, -22.4, -3 + tail * 0.7, -18);
  g.quadraticCurveTo(-0.4 + tail * 0.7, -19.8, 2.4 + tail * 0.7, -18.6);
  g.fill();
  for (const k of [-1, 1]) {
    for (const i of [0, 1, 2])
      line(g, dark, 1.1, k * 4, -3.6, k * (7 + i * 1.7), -5 + i, k * (7.6 + i * 1.9), 0);
    line(g, shell, 1.8, k * 5, -5, k * 10, -7.4);
    g.save();
    g.translate(k * 11, -9.8);
    g.scale(k, 1);
    g.fillStyle = shell;
    g.beginPath();
    g.moveTo(0, 0);
    g.ellipse(0, 0, 3.3, 4.2, 0, -Math.PI / 2 + nip, Math.PI * 1.5 - nip);
    g.fill();
    g.restore();
  }
  blob(g, 0, -4.8, 6.8, 4.1, shell);
  blob(g, -1.4, -6.6, 3.4, 1.2, shine);
  for (const k of [-1, 1]) {
    blob(g, k * 2.1, -5.6, 1.4, 1.5, '#fff');
    blob(g, k * 2.1, -5.4, 0.75, 0.9, INK);
  }
  line(g, INK, 0.7, -1.4, -2.8, 0, -2.2, 1.4, -2.8);
  g.restore();
}

/** A spiky aloe, with bright tips. */
function aloe(g: Ctx, x: number, y: number, r: number, t: number): void {
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.05 + (((i * 4) % 9) / 8) * 0.9);
    const d = r * (1.75 + Math.sin(t * 0.04 + i) * 0.05);
    const [ex, ey] = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    const [sx, sy] = [-Math.sin(a) * r * 0.3, Math.cos(a) * r * 0.3];
    g.fillStyle = i % 2 ? '#3f9c86' : '#5fc0a0';
    g.beginPath();
    g.moveTo(x + sx, y + sy);
    g.quadraticCurveTo(x + Math.cos(a) * d * 0.6 + sx, y + Math.sin(a) * d * 0.6 + sy, ex, ey);
    g.quadraticCurveTo(x + Math.cos(a) * d * 0.6 - sx, y + Math.sin(a) * d * 0.6 - sy, x - sx, y - sy);
    g.fill();
    line(g, '#ff7a4f', 1.3, x + Math.cos(a) * d * 0.84, y + Math.sin(a) * d * 0.84, ex, ey);
  }
  blob(g, x, y, r * 0.8, r * 0.5, '#2c7768');
}

/** Golden Grassland: ochre earth, with pebbles, little burrows and buried bulbs. */
function ochre(g: Ctx, w: number): void {
  g.fillStyle = '#c9803f';
  g.fillRect(0, 0, w, HEIGHT);
  ['#d8934c', '#bd7236', '#cd863f', '#ab622f', '#ba7237'].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 10; x += 10)
      g.lineTo(x, 36 + i * 55 + Math.sin(x * 0.013 + i * 3) * 8 + Math.sin(x * 0.045 + i) * 4);
    g.lineTo(w + 10, HEIGHT);
    g.fill();
  });
  for (let i = 0; i < w * 0.5; i++)
    line(
      g,
      i % 3 ? '#8a4a2455' : '#ffe0a366',
      0.9,
      noise(i) * w,
      noise(i + 900) * HEIGHT,
      noise(i) * w + 3 + noise(i + 7) * 3,
      noise(i + 900) * HEIGHT,
    );
  for (let i = 0; i < w / 17; i++) {
    const x = noise(i + 300) * w;
    const y = 14 + noise(i + 500) * (HEIGHT - 22);
    if (i % 3 === 0) {
      blob(g, x, y, 6, 4, '#e9c79a', noise(i));
      blob(g, x + 7, y + 2, 3.4, 2.6, '#a88a78');
      blob(g, x - 1.4, y - 1.2, 2.6, 1.1, '#fff0d2', noise(i));
    } else if (i % 3 === 1) {
      // A bulb, with its roots
      blob(g, x, y, 4, 4.6, '#c0527a');
      blob(g, x - 1, y - 0.6, 1.2, 2.6, '#e88aa8');
      line(g, '#f0c4a0', 0.9, x, y + 4, x - 3, y + 9);
      line(g, '#f0c4a0', 0.9, x, y + 4, x + 2.6, y + 9);
      line(g, '#8fae4a', 1.4, x, y - 4, x + 1, y - 8);
    } else {
      blob(g, x, y, 6.5, 4, '#7c4326');
      blob(g, x, y + 0.9, 5.2, 2.8, '#5d2f1d');
    }
  }
}

/** Red Dunes: smooth sweeping bands of red sand. */
function redSand(g: Ctx, w: number): void {
  g.fillStyle = '#d3563a';
  g.fillRect(0, 0, w, HEIGHT);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = ['#e06a45', '#c94c37', '#ea7c50', '#bb4334'][i % 4];
    g.beginPath();
    g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 10; x += 10)
      g.lineTo(x, 8 + i * 20 + Math.sin(x * 0.012 + i * 0.7) * 13 + Math.sin(x * 0.031 + i * 1.9) * 4);
    g.lineTo(w + 10, HEIGHT);
    g.fill();
  }
  g.strokeStyle = '#ffc09a80';
  g.lineWidth = 1.2;
  g.lineCap = 'round';
  for (let i = 0; i < w / 9; i++) {
    const x = noise(i + 40) * w;
    const y = 14 + noise(i + 640) * (HEIGHT - 22);
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + 6, y - 3.4, x + 12, y);
    g.quadraticCurveTo(x + 18, y + 3.4, x + 24, y);
    g.stroke();
  }
  // Desert roses: little stone flowers
  for (let i = 0; i < w / 42; i++) {
    const [x, y] = [noise(i + 210) * w, 20 + noise(i + 410) * (HEIGHT - 32)];
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + i;
      blob(g, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 3.2, 1.7, k % 2 ? '#ffd9b8' : '#f5b894', a);
    }
  }
}

/** Boulder Hills: big rounded blocks of pink and grey stone, with patches of lichen. */
function boulders(g: Ctx, w: number): void {
  g.fillStyle = '#6d4a5c';
  g.fillRect(0, 0, w, HEIGHT);
  const [wide, high] = [46, 32];
  for (let row = 0; row * high < HEIGHT + high; row++)
    for (let i = -1; i * wide < w + wide; i++) {
      const k = row * 23 + i * 11;
      const x = i * wide + (row % 2) * 23 + noise(k) * 6;
      const y = row * high + noise(k + 2) * 5;
      const [bw, bh] = [wide - 1.6 - noise(k + 4) * 3, high - 1.4 - noise(k + 6) * 3];
      g.fillStyle = ['#c08a8c', '#b07c86', '#cf9b94', '#a37282'][Math.floor(noise(k + 9) * 4)];
      g.beginPath();
      g.roundRect(x, y, bw, bh, 12);
      g.fill();
      blob(g, x + bw * 0.4, y + 6, bw * 0.28, 2.6, '#ffe0d055', -0.06);
      if (Math.floor(noise(k + 13) * 4) === 0)
        for (const [dx, dy, r] of [
          [16, 17, 4],
          [23, 14, 2.6],
          [21, 21, 2.2],
        ] as const)
          blob(g, x + dx, y + dy, r, r * 0.8, '#d6c95c');
    }
}

function acacias(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  const high = i % 3 ? 0.78 : 0.95;
  g.lineCap = 'round';
  g.lineWidth = 0.06;
  g.beginPath();
  g.moveTo(0, 0.1);
  g.quadraticCurveTo(0.03 * flip, -high * 0.4, -0.02 * flip, -high * 0.55);
  g.stroke();
  g.lineWidth = 0.04;
  for (const to of [-0.3, -0.05, 0.28]) {
    g.beginPath();
    g.moveTo(-0.02 * flip, -high * 0.52);
    g.quadraticCurveTo(to * 0.4 * flip, -high * 0.75, to * flip, -high);
    g.stroke();
  }
  // Flat layers of leaves
  for (const [x, y, rx, ry] of [
    [-0.24, -0.98, 0.34, 0.085],
    [0.22, -1.03, 0.36, 0.09],
    [0, -1.13, 0.3, 0.08],
  ]) {
    g.beginPath();
    g.ellipse(x * flip, y * high, rx, ry, 0, 0, Math.PI * 2);
    g.fill();
  }
}

/** Bare old trees, and an arch of rock. */
function desert(g: Ctx, i: number): void {
  g.lineCap = 'round';
  if (i % 3 === 0) {
    g.lineWidth = 0.2;
    g.beginPath();
    g.moveTo(-0.42, 0.12);
    g.bezierCurveTo(-0.5, -0.9, 0.36, -0.86, 0.4, 0.12);
    g.stroke();
    return;
  }
  const flip = i % 2 ? -1 : 1;
  for (const [width, ...p] of [
    [0.07, 0, 0.1, 0.05, -0.45],
    [0.05, 0.05, -0.45, -0.18, -0.85],
    [0.05, 0.05, -0.45, 0.24, -0.9],
    [0.03, -0.08, -0.66, -0.34, -0.7],
    [0.03, 0.16, -0.7, 0.42, -0.72],
    [0.025, 0.2, -0.8, 0.12, -1.02],
  ]) {
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(p[0] * flip, p[1]);
    g.lineTo(p[2] * flip, p[3]);
    g.stroke();
  }
}

/** Great stones balanced on each other. */
function stacks(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  for (const [x, y, rx, ry, turn] of i % 3
    ? [
        [-0.26, -0.12, 0.34, 0.26, 0],
        [0.28, -0.1, 0.36, 0.24, 0],
        [0, -0.44, 0.33, 0.2, 0.12],
        [0.06, -0.73, 0.2, 0.15, -0.15],
      ]
    : [
        [0, -0.12, 0.44, 0.28, 0],
        [-0.12, -0.5, 0.2, 0.22, 0.2],
        [0.2, -0.46, 0.18, 0.17, -0.2],
      ]) {
    g.beginPath();
    g.ellipse(x * flip, y, rx, ry, turn * flip, 0, Math.PI * 2);
    g.fill();
  }
}

export const MEERKATS: Theme = {
  id: 'meerkats',
  animal: meerkat,
  home: burrow,
  entrance: tussock,
  grabber: scorpion,
  spike: aloe,
  vent: windHole,
  spray: ['#ffe6b8', '#ffffff', '#e8b878'],
  splash: ['#ffd98a', '#ffffff', '#ffb052'],
  prick: ['#5fc0a0', '#ffffff'],
  planks: ['#e3b982', '#cfa06a', '#f0cfa0'],
  looks: [
    {
      sky: ['#2a6fb0', '#6fb8c8', '#ffe0a0', '#ffc080'],
      later: ['#352a6a', '#b04a7a', '#ff8a5a'],
      washes: ['#ffb070', '#ffe890', '#7fd0d0'],
      clouds: ['#fffaf0c8', '#e0b8a0a0'],
      light: SUN,
      stars: 'come out',
      far: plain('#7a7a38', '#d0b050', '#f6e08a90'),
      hills: [
        ['#b8a048', '#6a6838'],
        ['#98904a', '#565432'],
        ['#7a7c40', '#35382a'],
      ],
      strew: mixed(
        blades(['#e8cc68', '#b8a048', '#d8b858'], 12),
        clumps('#5f7038', '#a8a850', 5),
        blades(['#f0d880', '#98a048'], 9),
        stones(['#b08a68', '#d0a880']),
      ),
      rim: '#ffe48f',
      turf: '#e0b850',
      paint: ochre,
      tufts: mixed(
        blades(['#e8d068', '#c8b048', '#a8b850'], 9),
        blades(['#f0dc80', '#b8b850'], 7),
        stalks('#8fa048', ['#ff8a60', '#ffd860'], 7),
      ),
      hangs: mixed(strands('#b87848', 13), strands('#9a6038', 9)),
      skyline: acacias,
    },
    {
      sky: ['#1f4a90', '#7a78b8', '#f0a090', '#ffd090'],
      later: ['#281c58', '#8a2a70', '#f0607a'],
      washes: ['#ff8a70', '#ffd080', '#b070d0'],
      clouds: ['#ffe0d0a0', '#c88aa088'],
      light: SUN,
      stars: 'come out',
      far: plain('#6a3a5c', '#d08a8a', '#ffd8b860'),
      hills: [
        ['#8f5a92', '#54366c'],
        ['#74487e', '#41295a'],
        ['#563666', '#2c1b40'],
      ],
      strew: mixed(
        blades(['#f0a868', '#c8785a'], 9),
        stones(['#ffb088', '#c86a58'], 2.6),
        blades(['#a8a868', '#d8b070'], 7),
        clumps('#7a5a50', '#b08a68', 3.4),
      ),
      rim: '#ffd2a0',
      turf: '#f58a5a',
      paint: redSand,
      tufts: mixed(
        blades(['#d8b868', '#a8a060'], 7),
        stones(['#ffb890', '#d07860'], 2),
        blades(['#f0c880', '#c89060'], 5),
      ),
      hangs: mixed(teeth(['#c94c37', '#e06a45'], 7), strands('#c88058', 10)),
      skyline: desert,
    },
    {
      sky: ['#2c3c88', '#8a78c0', '#f0a0b8', '#ffd8b8'],
      later: ['#17174a', '#5a3a8c', '#d06a9c'],
      washes: ['#ffa0b0', '#8a90f0', '#ffd0a0'],
      clouds: ['#fff0f4b0', '#b090c090'],
      light: SUN,
      stars: 'come out',
      far: plain('#6a5f90', '#c890b0', '#f0d8f060'),
      hills: [
        ['#a888b8', '#605890'],
        ['#8a70a8', '#4c4678'],
        ['#6a5c90', '#2c2a50'],
      ],
      strew: mixed(
        stones(['#c0a0c0', '#8a78a8'], 3.4),
        blades(['#d8b8a0', '#a8a088'], 9),
        clumps('#6a6088', '#b098b8', 4.4),
        blades(['#c8b878', '#9890a0'], 8),
      ),
      rim: '#ffe6d2',
      turf: '#d8b0a0',
      paint: boulders,
      tufts: mixed(
        blades(['#d0c868', '#a8b060'], 7),
        stones(['#d8a8a8', '#a88090'], 2.4),
        stalks('#a8a060', ['#ff9fc0', '#fff0c0'], 6),
      ),
      hangs: mixed(
        strands('#a87868', 11),
        teeth(['#a37282', '#c08a8c'], 7),
        strands('#8a9a50', 10, '#c0c860'),
      ),
      skyline: stacks,
    },
    {
      sky: ['#3f8ab8', '#90ccc0', '#f0e8a8', '#ffd0a0'],
      later: ['#3a2f70', '#a84a80', '#ff9a6a'],
      washes: ['#ffe0a0', '#a0e0c0', '#ffb898'],
      clouds: ['#fffdf4d0', '#d8c8a8a0'],
      light: SUN,
      stars: 'come out',
      far: plain('#6a7f48', '#c0c070', '#f0f0a870'),
      hills: [
        ['#a8a868', '#62704a'],
        ['#889058', '#4e5c42'],
        ['#6c7848', '#2f3c30'],
      ],
      strew: mixed(
        blades(['#d8d078', '#a0b060'], 11),
        clumps('#5a7040', '#a0b860', 4.6),
        stones(['#c0a078', '#a08868'], 2.6),
      ),
      rim: '#ffe8b0',
      turf: '#c8bc58',
      paint: clay,
      tufts: mixed(
        blades(['#c0c860', '#98b050'], 9),
        stalks('#90a050', ['#ff90a0', '#fff0a0', '#ffb060'], 7),
        stones(['#e8c090', '#b08058'], 2),
      ),
      hangs: mixed(strands('#8a5a38', 14), strands('#90a050', 10, '#c0c860')),
      skyline: bottleTrees,
    },
    {
      sky: ['#3a3f98', '#a06ab0', '#ff9a88', '#ffe0a0'],
      later: ['#1c1650', '#6a2a78', '#e85a70'],
      washes: ['#ffb080', '#ff80a0', '#a090ff'],
      clouds: ['#ffe8d8b0', '#c080a090'],
      light: SUN,
      stars: 'come out',
      far: plain('#84485c', '#e8a080', '#ffe0b860'),
      hills: [
        ['#b0688a', '#743f70'],
        ['#93547c', '#57305e'],
        ['#70406a', '#331c44'],
      ],
      strew: mixed(
        stones(['#e8a088', '#b0607a'], 3),
        blades(['#e0b070', '#b88870'], 8),
        teeth(['#7a4470'], -8),
      ),
      rim: '#ffecc8',
      turf: '#f0a070',
      paint: strata,
      tufts: mixed(
        blades(['#e0c070', '#b0a860'], 6),
        stones(['#f8d0a8', '#b85848'], 2.2),
        stalks('#a08858', ['#ff80a8', '#ffe090'], 6),
      ),
      hangs: mixed(teeth(['#b04c44', '#d9735a'], 9), strands('#b87058', 11)),
      skyline: buttes,
    },
  ],
  scenes: MEERKAT_SCENES,
  tunes: MEERKAT_TUNES,
  words: {
    title: 'Meerkat Run',
    one: 'Meerkat',
    many: 'Meerkats',
    tagline: 'Small paws, big dreams, wrong turn. Help them back to the burrow.',
    place: 'The dry country',
    home: 'the burrow',
    cheer: 'Snug as can be!',
    stairs: 'Lays twelve wooden planks as a staircase',
    guard: 'Holds up a tall stone and turns everyone back',
    worlds: ['Golden Grassland', 'Red Dunes', 'Boulder Hills', 'Baobab Flats', 'Whistling Canyon'],
    levels: [
      {
        name: 'The mound in the way',
        tip: 'Tap Tunnel, then tap a Meerkat. They will dig right through the mound.',
      },
      {
        name: 'One step up',
        tip: 'Tap Stairs, then a Meerkat a little before the ledge. If the planks run out too soon, tap them again.',
      },
      {
        name: 'Off the high bank',
        tip: 'It is a long way down! Give everyone a balloon before the edge.',
      },
      {
        name: 'Over the aloes',
        tip: 'Stairs from the edge, then a Guard to hold the rest. Tap the builder again for more planks, then Let go.',
      },
      {
        name: 'Down the red dune',
        tip: 'Dig goes straight down, but nobody can dig through shiny green crystal.',
      },
      { name: 'Suckers for climbing', tip: 'Suckers let a Meerkat walk straight up a wall.' },
      {
        name: 'The hidden hollow',
        tip: 'Slope digs downhill. Find a way past the green crystal to the hollow below.',
      },
      {
        name: 'Pepper in the air',
        tip: 'Ah... ah... choo! A sneeze blows a hole, but the sneezer drifts off in a bubble.',
      },
      { name: 'Mind the scorpion', tip: 'A scorpion grabs whoever walks past. Build over the top.' },
      {
        name: 'Three walls to go',
        tip: 'Three jobs for three problems. The first one is getting down.',
      },
      {
        name: 'The crystal ledge',
        tip: 'Find the safe place to drop down, then keep the crowd away from the scorpion.',
      },
      { name: 'The whole mob', tip: 'One brave climber can open the way for all the rest.' },
      {
        name: 'Round the back',
        tip: 'The burrow is up above, and a scorpion waits below. Hold the others back while someone builds.',
      },
      {
        name: 'Nobody on guard',
        tip: 'No Guards today! But nobody can leave a hole, until someone facing the burrow builds a way out.',
      },
      {
        name: 'A softer landing',
        tip: 'Too far to fall, and only one balloon. Could someone build the others a place to land?',
      },
      {
        name: 'Planks and patience',
        tip: 'A long way to go, and no Guards. Keep the others safe until the whole path is ready.',
      },
      {
        name: 'Through the roof',
        tip: 'Wind holes toss everyone up, but the roof is in the way. Could someone up there make a hole?',
      },
      {
        name: 'Put a lid on it',
        tip: 'Two wind holes toss everyone into trouble. Cover one, and dig one away where crystal lies below.',
      },
      {
        name: 'The other way round',
        tip: 'A wind hole tosses you the way you are walking. Can you reach this one from the other side?',
      },
      {
        name: 'One last gust',
        tip: 'Look at the far end first. Someone must open the roof before the last wind hole is any use.',
      },
    ],
  },
};
