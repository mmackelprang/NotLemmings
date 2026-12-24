// The first theme, and the one the game is named after: small silver fish on a moonlit beach.
import { GRUNION_TUNES } from '../audio/grunions.ts';
import { INK, blob, line, type Animal, type Ctx } from '../view/characters.ts';
import { bricks, coral, sand } from '../view/paint.ts';
import { clam } from '../view/entrances.ts';
import { blades, clumps, mixed, stalks, stones, strands, teeth } from '../view/growth.ts';
import { sea, type Light } from '../view/scenery.ts';
import { LEVELS, WORLDS } from '../levels/index.ts';
import { slate, timber } from '../view/materials.ts';
import { quay, seaStacks } from '../view/skylines.ts';
import { spout } from '../view/vents.ts';
import { GRUNION_SCENES } from './scenes.ts';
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
  entrance: clam,
  grabber: crab,
  spike: urchin,
  vent: spout,
  spray: ['#c8f4ff', '#ffffff', '#8fdcf4'],
  splash: ['#8ff7e8', '#ffffff', '#5ff0df'],
  prick: ['#c08bff', '#ffffff'],
  planks: ['#c98a4b', '#b5763a', '#d79c5f'],
  looks: [
    {
      sky: ['#0a1c40', '#1f3f78', '#2f7f9c', '#7cc0b4'],
      later: ['#5a62b8', '#d58fb4', '#ffc08a'],
      washes: ['#6a5fd0', '#2fa6b0', '#c86fa8'],
      clouds: ['#a9c4e666', '#4b639a88'],
      light: MOON,
      stars: 'fade',
      far: sea(['#4fb6ba', '#2784a0', '#1c5a86', '#123f66'], '#fff3c4a0', '#a8ecf04d'),
      hills: [
        ['#3f8f94', '#1c5470'],
        ['#3a7a78', '#17465e'],
        ['#4a6f5c', '#123a50'],
      ],
      strew: mixed(
        blades(['#7fb28a', '#5f9a8a', '#a8bf86'], 11),
        stones(['#7f8fae', '#a08fae']),
        blades(['#c9b98a', '#8fae8a'], 8),
      ),
      rim: '#ffeec4',
      turf: '#f7d391',
      paint: sand,
      tufts: mixed(
        blades(['#8fbf6a', '#b9c86a', '#6fa368'], 8),
        stones(['#c9a88a', '#a98f86', '#e6d0b0'], 1.8),
        blades(['#d9c878', '#a9bf68'], 5),
      ),
      hangs: mixed(strands('#a8743f', 11), teeth(['#d9a868', '#c08a50'], 5)),
    },
    {
      sky: ['#0b1a4a', '#37379a', '#8a62c4', '#e08fc0'],
      later: ['#5a62b8', '#d58fb4', '#ffc08a'],
      washes: ['#ff7fb5', '#3fb8d0', '#9a6af0'],
      clouds: ['#c9b0f05c', '#5a4fa088'],
      light: MOON,
      stars: 'fade',
      far: sea(['#8a8ae0', '#4f78c8', '#3a4f9c', '#28306e'], '#fff3c4a0', '#c8c4ff4d'),
      hills: [
        ['#7a5fc0', '#34408c'],
        ['#a0569c', '#3a3580'],
        ['#5a58ae', '#1f2560'],
      ],
      strew: mixed(
        stalks('#ff9fb0', ['#ffd0a0', '#ff7fa8'], 11),
        clumps('#c0508a', '#f08aa8', 5),
        blades(['#4fc0b0', '#3f96b8'], 12),
        clumps('#4a80c8', '#7fc0e0', 4),
      ),
      rim: '#ffc9bd',
      turf: '#f58a94',
      paint: coral,
      tufts: mixed(
        stalks('#ffb59a', ['#ffe0a0', '#ff6f9a'], 7),
        blades(['#3fbfa0', '#2f9a98', '#7fd8a8'], 8),
        clumps('#b8457a', '#f58ab0', 2.6),
      ),
      hangs: mixed(strands('#2f9a80', 14, '#5fc89a'), teeth(['#c9566e', '#e87a86'], 7)),
      skyline: seaFans,
    },
    {
      sky: ['#141c40', '#57407e', '#c0688a', '#ffb088'],
      later: ['#5a62b8', '#d58fb4', '#ffc08a'],
      washes: ['#ff9f7a', '#7a5fd0', '#ff7fa0'],
      clouds: ['#ffc9b866', '#8a5a8c80'],
      light: MOON,
      stars: 'fade',
      far: sea(['#f0a08c', '#a86a94', '#5f5488', '#38406e'], '#fff3c4a0', '#ffd8c84d'),
      hills: [
        ['#a0688a', '#54406e'],
        ['#94607a', '#45375f'],
        ['#7a5a78', '#30284c'],
      ],
      strew: mixed(
        blades(['#d0a07a', '#b08a7a'], 9),
        stones(['#e0b08a', '#b87a8a']),
        clumps('#6a5a80', '#a07a98', 4),
      ),
      rim: '#fff3cf',
      turf: '#fbdc9c',
      paint: bricks,
      tufts: mixed(
        blades(['#9abf6a', '#c8c870'], 6),
        stones(['#ff9f8a', '#ffe0c0', '#7fc8c0'], 1.7),
        stones(['#d8b080', '#c09468'], 1.8),
      ),
      hangs: mixed(strands('#4f9a78', 10, '#7fc08a'), teeth(['#e0b068', '#c99550'], 5)),
      skyline: castles,
    },
    {
      sky: ['#0c2338', '#1d5566', '#4f9a90', '#e8c890'],
      later: ['#4a5fa8', '#c890b0', '#ffc890'],
      washes: ['#3fb0a0', '#e0a070', '#5a78c8'],
      clouds: ['#c8dcd066', '#3f6a7888'],
      light: MOON,
      stars: 'fade',
      far: sea(['#8fc4a8', '#3f8f92', '#23647c', '#173f58'], '#fff3c4a0', '#c8f4e04d'),
      hills: [
        ['#4f8a92', '#23566a'],
        ['#3f7480', '#1c4458'],
        ['#345c68', '#142f42'],
      ],
      strew: mixed(
        blades(['#8fae7a', '#b0a878'], 9),
        stones(['#a89888', '#7f8f98']),
        clumps('#2f6468', '#6f9f88', 3.6),
      ),
      rim: '#ffe9c0',
      turf: '#d8b078',
      paint: timber,
      tufts: mixed(
        blades(['#8fc07a', '#c0c878'], 6),
        stones(['#f0e0c8', '#c0a890'], 1.7),
        stalks('#c89868', ['#ffe8c8', '#ff9f8a'], 5),
      ),
      hangs: mixed(strands('#c8a070', 14), strands('#4f9a80', 11, '#7fc09a'), strands('#a87850', 9)),
      skyline: quay,
    },
    {
      sky: ['#0d1440', '#2b3f8c', '#5a86c8', '#b8d8e0'],
      later: ['#5a62b8', '#d58fb4', '#ffd0a0'],
      washes: ['#7f9af0', '#4fc0d0', '#b88ae0'],
      clouds: ['#d0e0ff70', '#5068a890'],
      light: MOON,
      stars: 'fade',
      far: sea(['#a0d0dc', '#4f90c0', '#2f5f9c', '#1c3a70'], '#fff3c4a0', '#e0f8ff66'),
      hills: [
        ['#5f82b4', '#2f4f88'],
        ['#4c6ca0', '#263f74'],
        ['#3a5484', '#18294f'],
      ],
      strew: mixed(
        stones(['#a8b8d0', '#7f90b0'], 3),
        blades(['#6fae9a', '#8fb8a0'], 8),
        teeth(['#4a6490'], -8),
      ),
      rim: '#e4f6ff',
      turf: '#9cc4c8',
      paint: slate,
      tufts: mixed(
        blades(['#5fb898', '#8fd0a0'], 6),
        stones(['#d8e4f0', '#8fa4c0'], 2.1),
        stalks('#6f9ac0', ['#ffb0c0', '#ffe0a8'], 5),
      ),
      hangs: mixed(teeth(['#657f9d', '#7f9ab6'], 9), strands('#3f9a88', 14, '#6fc8a8')),
      skyline: seaStacks,
    },
  ],
  scenes: GRUNION_SCENES,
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
