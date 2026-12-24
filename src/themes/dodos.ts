// Dodos on a tropical island, by day. All drawn for this game.
import { DODO_TUNES } from '../audio/dodos.ts';
import { HEIGHT } from '../sim/index.ts';
import { INK, blob, line, type Animal, type Ctx } from '../view/characters.ts';
import { noise } from '../view/paint.ts';
import { log } from '../view/entrances.ts';
import { blades, clumps, mixed, stalks, stones, strands, teeth } from '../view/growth.ts';
import { plain, sea, type Light } from '../view/scenery.ts';
import { minerals, wetStone } from '../view/materials.ts';
import { canopy, cones } from '../view/skylines.ts';
import { geyser } from '../view/vents.ts';
import { DODO_SCENES } from './scenes.ts';
import type { Theme } from './theme.ts';

const SUN: Light = { color: '#fff0a8', halo: '#fff0a8', sets: '#ff8a4a' };
const BACK = '#76839c';

const dodo: Animal = {
  colors: ['#ff7f5c', '#ffc23e', '#2fd0b0', '#5a9bff', '#ff86bd', '#a6dc55'],
  leg: () => '#f0a83c',
  plank: '#d8c15c',
  // A stubby wing
  arm: (g, fin, x, y, turn) => {
    blob(g, x, y, 3, 1.8, fin, turn);
  },
  // A big leaf
  shield: (g) => {
    line(g, '#2f7a3a', 1.2, 6.6, 3, 6.6, -4);
    g.fillStyle = '#58c25a';
    g.beginPath();
    g.moveTo(6.6, 1.5);
    g.bezierCurveTo(1.6, -3, 2.6, -11, 6.8, -15.6);
    g.bezierCurveTo(10.8, -11, 11.6, -3, 6.6, 1.5);
    g.fill();
    line(g, '#d8f3a6', 0.7, 6.6, 1, 6.8, -13.5);
    for (const y of [-3, -6.5, -10]) {
      line(g, '#d8f3a6', 0.5, 6.7, y, 4.2, y - 2);
      line(g, '#d8f3a6', 0.5, 6.7, y, 9.2, y - 2);
    }
  },
  body: (g, p, { step, sway, shut, adrift }) => {
    // Curly tail feathers
    for (const [x, y, r] of [
      [-5.6, -7.6, 2.1],
      [-7, -5.8, 1.9],
      [-5.6, -4.3, 1.7],
    ] as const)
      blob(g, x, y + sway * 0.6, r * 1.2, r, p.fin);
    blob(g, -6.8, -6.4 + sway * 0.6, 1.1, 0.8, '#ffffff66');

    // A plump body, and a neck that nods with each step
    const nod = step * 0.35;
    blob(g, -0.5, -5, 5.6, 4.7, BACK);
    line(g, BACK, 4.4, 1.8, -7, 2 + nod, -11.6);
    blob(g, 0.7, -4.4, 4.3, 3.8, '#a9b4c9');
    blob(g, 1.8, -4, 2.9, 2.9, '#dde3ee');
    // Head feathers
    line(g, p.fin, 1.1, 0.6 + nod, -13.6, -1.6 + nod, -15.6);
    line(g, p.fin, 1.1, 1.4 + nod, -14, 0.6 + nod, -16.6);
    blob(g, 2.1 + nod, -12, 3.1, 2.8, BACK);
    blob(g, 3.4 + nod, -11.6, 2.1, 2.2, '#ece0cf');

    // The famous beak
    g.fillStyle = '#f6c56b';
    g.beginPath();
    g.moveTo(4.4 + nod, -13.1);
    g.bezierCurveTo(7 + nod, -13.9, 10.4 + nod, -12.6, 9.6 + nod, -8.6);
    g.bezierCurveTo(8.6 + nod, -10, 6.8 + nod, -9.6, 4.6 + nod, -9.8);
    g.fill();
    g.fillStyle = '#6b4a3a';
    g.beginPath();
    g.moveTo(8.7 + nod, -12.2);
    g.bezierCurveTo(10.3 + nod, -11.4, 10.2 + nod, -10, 9.6 + nod, -8.6);
    g.quadraticCurveTo(9.1 + nod, -9.7, 7.9 + nod, -9.8);
    g.fill();
    if (adrift || shut) blob(g, 6 + nod, -9.4, 1.1, 0.8, '#c9566a');
    else line(g, '#a8703a', 0.5, 4.8 + nod, -11, 7.6 + nod, -10.9);

    if (shut) line(g, INK, 0.8, 2.4 + nod, -13.2, 4 + nod, -12.4, 2.4 + nod, -11.8);
    else {
      blob(g, 3.1 + nod, -12.6, 1.6, 1.7, '#fff');
      blob(g, 3.5 + nod, -12.6, 0.95, 1.1, INK);
      blob(g, 3.8 + nod, -13, 0.35, 0.35, '#fff');
    }
  },
};

/** Home: a huge soft nest among the ferns, with an egg keeping warm. */
function nest(g: Ctx, t: number): void {
  const glow = g.createRadialGradient(0, -14, 2, 0, -14, 50);
  glow.addColorStop(0, '#fff2a8b0');
  glow.addColorStop(1, '#fff2a800');
  g.fillStyle = glow;
  g.fillRect(-52, -66, 104, 68);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36 + Math.sin(t * 0.02 + i) * 0.03;
    const [x, y] = [Math.sin(a) * 31, -4 - Math.cos(a) * 28];
    const color = i % 2 ? '#3f9d55' : '#5cc06a';
    line(g, color, 1.6, 0, -4, x, y);
    for (let k = 3; k < 10; k++) {
      const [px, py, long] = [(x * k) / 10, -4 + ((y + 4) * k) / 10, (11 - k) * 0.8];
      for (const side of [-1, 1])
        line(
          g,
          color,
          1.5,
          px,
          py,
          px + Math.sin(a + side * 0.9) * long,
          py - Math.cos(a + side * 0.9) * long,
        );
    }
  }
  blob(g, 0, -9.5, 18, 4.6, '#7a4d2a');
  blob(g, -4, -12, 5, 6.2, '#fff8e6', -0.15);
  blob(g, 6, -11.4, 4.6, 5.6, '#dff1ee', 0.2);
  for (const [x, y] of [
    [4, -13],
    [7, -10.6],
    [8, -14],
  ])
    blob(g, x, y, 0.8, 0.8, '#7fbfb5');
  g.fillStyle = '#c98f45';
  g.beginPath();
  g.moveTo(-22, -8.5);
  g.bezierCurveTo(-20, 1.5, -12, 0, 0, 0);
  g.bezierCurveTo(12, 0, 20, 1.5, 22, -8.5);
  g.quadraticCurveTo(0, -2, -22, -8.5);
  g.fill();
  for (let i = 0; i < 26; i++) {
    const x = -20 + noise(i + 11) * 36;
    const y = -5.6 + noise(i + 71) * 4.6 - Math.abs(x) * 0.05;
    line(
      g,
      ['#f0c877', '#a86f30', '#e0ac58'][i % 3],
      0.9,
      x,
      y,
      x + 5 + noise(i) * 3,
      y - 1.6 + noise(i + 5) * 3,
    );
  }
}

/** A cheeky monkey, reaching out both ways. */
function monkey(g: Ctx, t: number, busy: boolean): void {
  g.save();
  const wave = busy ? Math.sin(t * 0.7) * 2.4 : Math.sin(t * 0.07) * 1.2;
  const [fur, dark, face] = ['#c98350', '#a5673a', '#fbdcb4'];
  // A curly tail
  g.strokeStyle = dark;
  g.lineWidth = 1.7;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(3, -2);
  g.bezierCurveTo(11, 1, 14, -5, 10.6, -6);
  g.bezierCurveTo(8.6, -6.4, 8.8, -3.6, 10.6, -4);
  g.stroke();
  for (const k of [-1, 1]) {
    line(g, dark, 2, k * 3, -7.6, k * 8, -8.4 - wave * k * 0.4, k * 9.8, -13 - wave * k);
    blob(g, k * 9.8, -14 - wave * k, 1.9, 1.9, face);
    blob(g, k * 4.4, -1.4, 3.2, 1.5, dark);
    blob(g, k * 4.8, -14.4, 1.9, 2.1, fur);
    blob(g, k * 4.8, -14.4, 1.1, 1.3, face);
  }
  blob(g, 0, -5, 4.9, 4.9, fur);
  blob(g, 0, -4.4, 3, 3.5, face);
  blob(g, 0, -14, 4.9, 4.6, fur);
  blob(g, -1.5, -14.4, 2, 2.1, face);
  blob(g, 1.5, -14.4, 2, 2.1, face);
  blob(g, 0, -12, 3, 2.1, face);
  for (const k of [-1, 1]) {
    blob(g, k * 1.5, -14.6, 0.95, 1.2, INK);
    blob(g, k * 1.5 + 0.3, -15.1, 0.35, 0.35, '#fff');
  }
  line(g, INK, 0.7, -1.7, -11.9, 0, -11.1, 1.7, -11.9);
  line(g, fur, 1.2, 0, -18, 1.4, -19.6);
  g.restore();
}

/** A bramble: a tangle of thorny stems with a flower. */
function bramble(g: Ctx, x: number, y: number, r: number, t: number): void {
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1.04 + (i / 8) * 0.92);
    const d = r * (1.6 + Math.sin(t * 0.04 + i) * 0.08 + (i % 2) * 0.2);
    const [ex, ey] = [x + Math.cos(a) * d, y + Math.sin(a) * d];
    line(g, i % 2 ? '#a34a78' : '#7d2f5c', 1.7, x, y, ex, ey);
    for (const k of [0.62, 0.86]) {
      const [tx, ty] = [x + Math.cos(a) * d * k, y + Math.sin(a) * d * k];
      line(g, '#ffd9ea', 0.7, tx - Math.sin(a) * 1.8, ty + Math.cos(a) * 1.8, tx, ty);
      line(g, '#ffd9ea', 0.7, tx + Math.sin(a) * 1.8, ty - Math.cos(a) * 1.8, tx, ty);
    }
  }
  blob(g, x, y, r, r * 0.9, '#4a1d3d');
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    blob(g, x - 1 + Math.cos(a) * 2, y - r * 0.45 + Math.sin(a) * 2, 1.5, 1.5, '#ff9ec7');
  }
  blob(g, x - 1, y - r * 0.45, 1.2, 1.2, '#ffe28a');
}

/** Palm Cove: rich earth full of roots, coconuts and pebbles, in soft layers. */
function earth(g: Ctx, w: number): void {
  g.fillStyle = '#b9764a';
  g.fillRect(0, 0, w, HEIGHT);
  ['#c98757', '#a9653d', '#bd7a4c', '#985734', '#ab693f'].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 10; x += 10)
      g.lineTo(x, 40 + i * 54 + Math.sin(x * 0.017 + i * 2.4) * 11 + Math.sin(x * 0.06 + i) * 2.5);
    g.lineTo(w + 10, HEIGHT);
    g.fill();
  });
  for (let i = 0; i < w * 0.5; i++)
    blob(
      g,
      noise(i) * w,
      noise(i + 900) * HEIGHT,
      0.7 + noise(i + 7),
      0.6 + noise(i + 8) * 0.7,
      i % 3 ? '#6f3d2466' : '#ffd9a877',
    );
  for (let i = 0; i < w / 16; i++) {
    const x = noise(i + 300) * w;
    const y = 14 + noise(i + 500) * (HEIGHT - 22);
    if (i % 3 === 0) {
      // Half a coconut
      blob(g, x, y, 5.6, 5.6, '#5f3a22');
      blob(g, x, y, 4.2, 4.2, '#fff8ea');
      blob(g, x, y, 2.3, 2.3, '#d9cbb4');
    } else if (i % 3 === 1) {
      // Roots
      line(g, '#e2ab78', 1.8, x, y, x + 7, y + 6, x + 6, y + 14);
      line(g, '#e2ab78', 1.2, x + 7, y + 6, x + 14, y + 9);
    } else {
      blob(g, x, y, 5, 3.4, '#8d97a3', noise(i) * 3);
      blob(g, x - 1, y - 1, 2.4, 1.2, '#c0c9d2', noise(i) * 3);
    }
  }
}

/** Fern Forest: dark mossy ground, with toadstools and fallen leaves. */
function moss(g: Ctx, w: number): void {
  g.fillStyle = '#6f8a3f';
  g.fillRect(0, 0, w, HEIGHT);
  for (let i = 0; i < w * 0.32; i++) {
    const r = 8 + noise(i + 77) * 15;
    blob(
      g,
      noise(i) * w,
      noise(i + 900) * HEIGHT,
      r * 1.5,
      r * 0.8,
      ['#7f9c4899', '#5c753499', '#8fae5599', '#516a3099'][i % 4],
    );
  }
  for (let i = 0; i < w / 15; i++) {
    const x = noise(i + 40) * w;
    const y = 20 + noise(i + 640) * (HEIGHT - 26);
    if (i % 3 === 0) {
      line(g, '#fff1d6', 2.4, x, y, x, y - 5);
      g.fillStyle = '#ff7466';
      g.beginPath();
      g.arc(x, y - 5, 5, Math.PI, 0);
      g.fill();
      for (const k of [-2.4, 0.4, 2.8]) blob(g, x + k, y - 7 + Math.abs(k) * 0.3, 0.8, 0.8, '#fff');
    } else if (i % 3 === 1) {
      const turn = noise(i) * 6;
      blob(g, x, y, 6, 2.6, '#c9dc6a', turn);
      line(
        g,
        '#6b8a35',
        0.7,
        x - Math.cos(turn) * 5,
        y - Math.sin(turn) * 5,
        x + Math.cos(turn) * 5,
        y + Math.sin(turn) * 5,
      );
    } else {
      g.strokeStyle = '#d3e58ab0';
      g.lineWidth = 1.3;
      g.beginPath();
      for (let a = 0; a < 9; a += 0.4) g.lineTo(x + Math.cos(a) * a * 0.75, y + Math.sin(a) * a * 0.75);
      g.stroke();
    }
  }
}

/** Volcano Ridge: dark cooled lava in rounded lumps, still glowing in the cracks. */
function lava(g: Ctx, w: number): void {
  g.fillStyle = '#e87a3e';
  g.fillRect(0, 0, w, HEIGHT);
  const [wide, high] = [34, 25];
  for (let row = 0; row * high < HEIGHT + high; row++)
    for (let i = -1; i * wide < w + wide; i++) {
      const k = row * 31 + i * 7;
      const x = i * wide + (row % 2) * 17 + noise(k) * 7;
      const y = row * high + noise(k + 3) * 6;
      g.fillStyle = ['#775a7c', '#6a4f70', '#836587', '#5f4767'][Math.floor(noise(k + 9) * 4)];
      g.beginPath();
      g.roundRect(x, y, wide - 1.6 - noise(k + 4) * 2, high - 1.4 - noise(k + 5) * 2, 8);
      g.fill();
      blob(g, x + 11, y + 6, 7, 1.7, '#b293b338', -0.1);
      if (Math.floor(noise(k + 13) * 5) === 0)
        for (const [dx, dy, r] of [
          [12, 14, 2.2],
          [19, 11, 1.5],
          [21, 17, 1.9],
        ] as const)
          blob(g, x + dx, y + dy, r, r, '#43304c');
    }
}

function palms(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  for (const [x, high, size] of i % 3
    ? [
        [0, 0.95, 1],
        [-0.3, 0.62, 0.8],
      ]
    : [[0, 1.05, 1.05]]) {
    const top = x * flip + high * 0.2 * flip;
    g.lineCap = 'round';
    g.lineWidth = 0.055;
    g.beginPath();
    g.moveTo(x * flip, 0.1);
    g.quadraticCurveTo(x * flip, -high * 0.6, top, -high);
    g.stroke();
    for (const a of [-2.7, -2.2, -1.5, -0.9, -0.4, 0.1, 3.05]) {
      const [ex, ey] = [Math.cos(a) * 0.36 * size, Math.sin(a) * 0.2 * size + 0.13];
      g.beginPath();
      g.moveTo(top, -high);
      g.quadraticCurveTo(top + ex * 0.6, -high + ey - 0.24, top + ex, -high + ey);
      g.quadraticCurveTo(top + ex * 0.5, -high + ey - 0.1, top, -high);
      g.fill();
    }
  }
}

/** Tree ferns, and one round old tree. */
function forest(g: Ctx, i: number): void {
  if (i % 3 === 2) {
    g.fillRect(-0.05, -0.6, 0.1, 0.7);
    for (const [x, y, r] of [
      [0, -0.85, 0.27],
      [-0.25, -0.66, 0.2],
      [0.26, -0.68, 0.22],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    return;
  }
  const high = i % 2 ? 0.8 : 1;
  g.fillRect(-0.035, -high, 0.07, high + 0.1);
  g.lineCap = 'round';
  for (let k = -4; k <= 4; k++) {
    if (k === 0) continue;
    const out = k * 0.115;
    g.lineWidth = 0.05;
    g.beginPath();
    g.moveTo(0, -high);
    g.quadraticCurveTo(out, -high - 0.24 + Math.abs(k) * 0.03, out * 1.5, -high + 0.05 + Math.abs(k) * 0.035);
    g.stroke();
  }
}

function volcano(g: Ctx, i: number): void {
  const wide = i % 2 ? 0.7 : 0.95;
  const high = i % 2 ? 0.6 : 1;
  g.beginPath();
  g.moveTo(-wide, 0.12);
  g.quadraticCurveTo(-0.3, -high * 0.35, -0.17, -high);
  g.lineTo(-0.06, -high + 0.06);
  g.lineTo(0.05, -high + 0.02);
  g.lineTo(0.17, -high);
  g.quadraticCurveTo(0.3, -high * 0.35, wide, 0.12);
  g.fill();
  g.lineCap = 'round';
  g.strokeStyle = '#ff9a55';
  g.lineWidth = 0.035;
  g.beginPath();
  g.moveTo(-0.02, -high + 0.07);
  g.quadraticCurveTo(0.06, -high * 0.75, 0, -high * 0.55);
  g.moveTo(0.05, -high + 0.05);
  g.quadraticCurveTo(0.12, -high * 0.8, 0.16, -high * 0.68);
  g.stroke();
}

/** Deep in the forest there is no sea: pale mist, far trunks and slanting light. */
function mist(g: Ctx, w: number, top: number, bottom: number, x: number, t: number): void {
  const air = g.createLinearGradient(0, top - (bottom - top) * 0.5, 0, bottom);
  air.addColorStop(0, '#7fc09000');
  air.addColorStop(0.5, '#6fb58a');
  air.addColorStop(1, '#2f7059');
  g.fillStyle = air;
  g.fillRect(0, top - (bottom - top) * 0.5, w, (bottom - top) * 1.5);
  for (let i = 0; i < w / 60; i++) {
    const tx = (i + noise(i + 50) * 0.8) * 60;
    g.fillStyle = i % 2 ? '#4f957233' : '#3f836655';
    g.fillRect(tx, 0, 7 + noise(i) * 13, bottom);
  }
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `rgb(255 246 190 / ${0.07 + Math.sin(t * 0.015 + i * 2) * 0.03})`;
    const lean = (i - 1.5) * w * 0.16;
    g.beginPath();
    g.moveTo(x - 10, 0);
    g.lineTo(x + 10, 0);
    g.lineTo(x + lean + 60, bottom);
    g.lineTo(x + lean - 40, bottom);
    g.fill();
  }
}

export const DODOS: Theme = {
  id: 'dodos',
  animal: dodo,
  home: nest,
  entrance: log,
  grabber: monkey,
  spike: bramble,
  vent: geyser,
  spray: ['#ffffff', '#c8fff0', '#ffe8b0'],
  splash: ['#ffe28a', '#ffffff', '#8fe08a'],
  prick: ['#ff9ec7', '#ffffff'],
  planks: ['#d8c15c', '#bfa544', '#e8d67c'],
  looks: [
    {
      sky: ['#1f63b0', '#3f9ed0', '#8fdada', '#ffe6b0'],
      later: ['#5a3a9c', '#e0608a', '#ffb05a'],
      washes: ['#ffd0a0', '#7fe0e0', '#ffa8c0'],
      clouds: ['#ffffffd0', '#a9cfe8b0'],
      light: SUN,

      far: sea(['#7fe0d0', '#38b8c0', '#2088ac', '#1a5f8c'], '#fff3c4a0', '#d8fff04d'),
      hills: [
        ['#5fc08a', '#2a8a80'],
        ['#7fc060', '#1f7060'],
        ['#4f9a50', '#155044'],
      ],
      strew: mixed(
        clumps('#2f8a50', '#8fd068', 5),
        blades(['#a8d860', '#5fb858'], 11),
        stalks('#3f8a48', ['#ff8fa8', '#ffd060', '#ff7f5c'], 9),
        clumps('#3f9a68', '#b0d868', 4),
      ),
      rim: '#9be06a',
      turf: '#6fb848',
      paint: earth,
      tufts: mixed(
        blades(['#7fd058', '#a8e068', '#4fae50'], 8),
        stalks('#4f9a48', ['#ff7fa8', '#ffe060', '#ffffff'], 7),
        blades(['#8fd860', '#5fb850'], 6),
      ),
      hangs: mixed(strands('#8a5a34', 12), strands('#4f9a48', 13, '#7fd058')),
      skyline: palms,
    },
    {
      sky: ['#1c5f74', '#3f9a88', '#a8d890', '#f0f0b0'],
      later: ['#403a80', '#b0608c', '#f0a878'],
      washes: ['#f0f090', '#4fc0a8', '#a0e070'],
      clouds: ['#f0ffd866', '#7fc09a66'],
      light: SUN,

      far: mist,
      hills: [
        ['#5fa86a', '#2a6a58'],
        ['#4f8f4a', '#1f5548'],
        ['#3a7440', '#123c32'],
      ],
      strew: mixed(
        blades(['#8fc858', '#4f9a58'], 13),
        clumps('#2f6a48', '#6fae58', 5),
        stalks('#e8dcb8', ['#ff8a70', '#e070a0'], 7),
        clumps('#3a7a58', '#9ac060', 4),
      ),
      rim: '#d3f07a',
      turf: '#9cc84a',
      paint: moss,
      tufts: mixed(
        blades(['#a8d858', '#6fae48', '#d0e878'], 9),
        stalks('#fff1d6', ['#ff7466', '#ffb060'], 6),
        clumps('#5a9040', '#a8d058', 2.6),
      ),
      hangs: mixed(strands('#5f8a3a', 15, '#a0c858'), strands('#7a6038', 11)),
      skyline: forest,
    },
    {
      sky: ['#2c2c70', '#7a4a9c', '#e0708a', '#ffb870'],
      later: ['#241a50', '#7a2a5c', '#e0584a'],
      washes: ['#ff9060', '#8a5ae0', '#ff6f90'],
      clouds: ['#ffb09a80', '#6a3a6c98'],
      light: SUN,
      stars: 'come out',
      far: sea(['#ffb080', '#d8707a', '#8a4a80', '#4a2f60'], '#ffe0a0a0', '#ffc8a04d'),
      hills: [
        ['#4f7396', '#2c4068'],
        ['#3f5a80', '#243458'],
        ['#304668', '#18213e'],
      ],
      strew: mixed(
        stones(['#8a5a78', '#b0708a'], 3),
        blades(['#e08a58', '#b06070'], 9),
        teeth(['#5a3050'], -9),
        clumps('#6a3a60', '#c0687a', 4),
      ),
      rim: '#ffc58a',
      turf: '#a87898',
      paint: lava,
      tufts: mixed(
        stones(['#a080a0', '#7a5a7c'], 2.2),
        blades(['#ff9a58', '#ffc070'], 6),
        stones(['#8a688c', '#c09ab0'], 1.8),
        stalks('#8a5a70', ['#ffb060', '#ff7f58'], 5),
      ),
      hangs: mixed(teeth(['#7a5a7c', '#5f4767'], 10), teeth(['#ff9a55', '#6a4f70', '#7a5a7c'], 8)),
      skyline: volcano,
    },
    {
      sky: ['#1a4f9a', '#2f9ac0', '#8fe0d0', '#f0f8d0'],
      later: ['#4a3a90', '#d0689c', '#ffc080'],
      washes: ['#a0f0e0', '#ffd0d8', '#7fc0ff'],
      clouds: ['#ffffffd8', '#a8d8e4b0'],
      light: SUN,

      far: sea(['#a0f0dc', '#4fc8c8', '#2f98b0', '#1f6f90'], '#fff3c4a0', '#e8fff066'),
      hills: [
        ['#58b0a0', '#2a7a80'],
        ['#4a9c84', '#1f6068'],
        ['#3a8068', '#15454c'],
      ],
      strew: mixed(
        clumps('#2f8070', '#80d0a0', 5),
        stalks('#3f8a70', ['#ffb0d0', '#fff0a0', '#c0a0ff'], 9),
        blades(['#90d8a0', '#50b090'], 11),
      ),
      rim: '#d0ffd8',
      turf: '#7fd09a',
      paint: wetStone,
      tufts: mixed(
        stalks('#4fa078', ['#ff9fd0', '#ffffff', '#ffe070'], 7),
        blades(['#90e0a0', '#58c088'], 8),
        clumps('#3f9070', '#90e0b0', 2.6),
      ),
      hangs: mixed(
        strands('#4fa078', 16, '#90e0a0'),
        strands('#c0f4f0', 9),
        strands('#3f8a70', 12, '#ffb0d0'),
      ),
      skyline: canopy,
    },
    {
      sky: ['#4a4a90', '#a070a8', '#f0a8a0', '#fff0c0'],
      later: ['#2c2060', '#8a3a70', '#f08060'],
      washes: ['#ffd8a0', '#a0e8e0', '#f0a0c0'],
      clouds: ['#fff6e8c0', '#c8a0b4a0'],
      light: SUN,
      stars: 'come out',
      far: plain('#8a6078', '#e0b0a0', '#fff0c060'),
      hills: [
        ['#a07898', '#6a5080'],
        ['#84648a', '#51406e'],
        ['#6a5078', '#32284e'],
      ],
      strew: mixed(
        blades(['#e0b070', '#c08a78'], 9),
        stones(['#f0c8a0', '#a87890'], 2.8),
        clumps('#7a5070', '#d08a80', 3.6),
      ),
      rim: '#fff4cc',
      turf: '#ffc468',
      paint: minerals,
      tufts: mixed(
        stones(['#ffe4a8', '#e88a60'], 2),
        blades(['#ffd070', '#e0a050'], 6),
        stalks('#c87058', ['#60d8c8', '#fff0b0'], 5),
      ),
      hangs: mixed(teeth(['#e89a58', '#d9764e'], 8), teeth(['#fbe6b8', '#f0b468'], 6)),
      skyline: cones,
    },
  ],
  scenes: DODO_SCENES,
  tunes: DODO_TUNES,
  words: {
    title: 'Dodo Run',
    one: 'Dodo',
    many: 'Dodos',
    tagline: 'Big beaks, tiny wings, no plan at all. Help them back to the nest.',
    place: 'The island',
    home: 'the nest',
    cheer: 'Home to roost!',
    stairs: 'Lays twelve bamboo planks as a staircase',
    guard: 'Holds up a big leaf and turns everyone back',
    worlds: ['Palm Cove', 'Fern Forest', 'Volcano Ridge', 'Lagoon Falls', 'Steam Valley'],
    levels: [
      {
        name: 'The hill in the way',
        tip: 'Tap Tunnel, then tap a Dodo. They will dig right through the hill.',
      },
      {
        name: 'One step up',
        tip: 'Tap Stairs, then a Dodo a little before the ledge. If the planks run out too soon, tap them again.',
      },
      {
        name: 'Dodos cannot fly',
        tip: 'It is a long way down, and those wings are no help! Give everyone a balloon before the edge.',
      },
      {
        name: 'Over the brambles',
        tip: 'Stairs from the edge, then a Guard to hold the rest. Tap the builder again for more planks, then Let go.',
      },
      {
        name: 'Down to the roots',
        tip: 'Dig goes straight down, but nobody can dig through shiny green crystal.',
      },
      { name: 'Suckers for climbing', tip: 'Suckers let a Dodo walk straight up a wall.' },
      {
        name: 'The hidden glade',
        tip: 'Slope digs downhill. Find a way past the green crystal to the glade below.',
      },
      {
        name: 'Pepper in the air',
        tip: 'Ah... ah... choo! A sneeze blows a hole, but the sneezer drifts off in a bubble.',
      },
      { name: 'Mind the monkey', tip: 'A monkey grabs whoever walks past. Build over the top.' },
      {
        name: 'Three walls to go',
        tip: 'Three jobs for three problems. The first one is getting down.',
      },
      {
        name: 'The crystal ledge',
        tip: 'Find the safe place to drop down, then keep the crowd away from the monkey.',
      },
      { name: 'The whole flock', tip: 'One brave climber can open the way for all the rest.' },
      {
        name: 'Round the back',
        tip: 'The nest is up above, and a monkey waits below. Hold the others back while someone builds.',
      },
      {
        name: 'Nobody on guard',
        tip: 'No Guards today! But nobody can leave a hole, until someone facing the nest builds a way out.',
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
        tip: 'Geysers toss everyone up, but the roof is in the way. Could someone up there make a hole?',
      },
      {
        name: 'Put a lid on it',
        tip: 'Two geysers toss everyone into trouble. Cover one, and dig one away where crystal lies below.',
      },
      {
        name: 'The other way round',
        tip: 'A geyser tosses you the way you are walking. Can you reach this one from the other side?',
      },
      {
        name: 'One last flight',
        tip: 'Look at the far end first. Someone must open the roof before the last geyser is any use.',
      },
    ],
  },
};
