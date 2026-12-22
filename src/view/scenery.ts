// Sky, sea and sand, drawn for this game.
import type { Level } from '../sim/index.ts';
import type { Ctx } from './characters.ts';
import { bricks, coral, noise, sand } from './paint.ts';

/** What makes one world look different from another. */
export interface Look {
  sky: readonly [top: string, bottom: string];
  /** The hills behind, from far to near. */
  hills: readonly [string, string, string];
  /** The pale edge along every surface. */
  rim: string;
  /** Fills the land with its material. */
  paint: (g: Ctx, w: number) => void;
  /** Something of its own standing on a hill, with its foot at (0, 0) and about 1 high. `i` varies it. */
  skyline?: (g: Ctx, i: number) => void;
}

/** Indexed by `Level.world`. */
const LOOKS: readonly [Look, Look, Look] = [
  {
    sky: ['#0b2545', '#2a7f95'],
    hills: ['#1a5a73', '#17506a', '#123f58'],
    rim: '#ffeec4',
    paint: sand,
  },
  {
    sky: ['#0a1f4d', '#6a5fc0'],
    hills: ['#30408c', '#29357a', '#212a66'],
    rim: '#ffc9bd',
    paint: coral,
    skyline: seaFans,
  },
  {
    sky: ['#14213d', '#d9777f'],
    hills: ['#4e3f6b', '#43355f', '#372b52'],
    rim: '#fff3cf',
    paint: bricks,
    skyline: castles,
  },
];

export function lookOf(world: Level['world']): Look {
  return LOOKS[world];
}

/**
 * Everything behind the land. `late` runs from 0 to 1 as the time runs out: the moon crosses
 * the sky, and then dawn comes. `drift` is how far the view has moved, in page pixels.
 */
export function backdrop(
  g: Ctx,
  look: Look,
  w: number,
  h: number,
  late: number,
  drift: number,
  t: number,
): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, look.sky[0]);
  sky.addColorStop(1, look.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  if (late > 0.5) {
    g.globalAlpha = (late - 0.5) * 1.3;
    const dawn = g.createLinearGradient(0, 0, 0, h);
    dawn.addColorStop(0, '#6a7fd0');
    dawn.addColorStop(1, '#ffc08a');
    g.fillStyle = dawn;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = '#fff6d8';
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = (0.35 + 0.5 * Math.abs(Math.sin(i + t * 0.02))) * (1 - late * 0.8);
    g.beginPath();
    g.arc(noise(i) * w, noise(i + 200) * h * 0.75, 0.7 + noise(i + 40) * 1.4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  const mx = w * (0.14 + late * 0.72);
  const mr = Math.min(w, h) * 0.085;
  // High enough to stay whole on a short, wide phone.
  const my = Math.max(mr + 6, h * 0.2 - Math.sin(late * Math.PI) * h * 0.09 + 14);
  moon(g, mx, my, mr);

  sea(g, w, h * 0.5, h, mx, t);
  look.hills.forEach((color, k) => {
    const shift = drift * (0.12 + k * 0.14);
    const height = (x: number): number => {
      const u = (x + shift) / (190 + k * 55) + k * 2.1;
      return h * (0.66 + k * 0.09) - (Math.sin(u) + Math.sin(u * 2.3 + 1) * 0.4) * h * 0.05;
    };
    g.fillStyle = g.strokeStyle = color;
    if (k < 2 && look.skyline) {
      const gap = 250 + k * 90;
      const size = Math.min(h * 0.24, 130) * (1 - k * 0.2);
      for (let i = Math.floor(shift / gap) - 1; i * gap - shift < w + gap; i++) {
        const x = (i + 0.3 + noise(i * 3 + k + 900) * 0.4) * gap - shift;
        g.save();
        // Set into the hill a little, so no gap shows on a slope.
        g.translate(x, height(x) + size * 0.12);
        g.scale(size, size);
        look.skyline(g, Math.abs(i) + k);
        g.restore();
      }
    }
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, height(x));
    g.lineTo(w + 12, h);
    g.fill();
  });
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

export function moon(g: Ctx, mx: number, my: number, mr: number): void {
  const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2);
  halo.addColorStop(0, '#fff3c455');
  halo.addColorStop(1, '#fff3c400');
  g.fillStyle = halo;
  g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
  g.fillStyle = '#fff3c4';
  g.beginPath();
  g.arc(mx, my, mr, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f0dca0';
  for (const [x, y, r] of [
    [-0.3, -0.2, 0.2],
    [0.35, 0.25, 0.26],
    [-0.1, 0.5, 0.13],
  ] as const) {
    g.beginPath();
    g.arc(mx + x * mr, my + y * mr, r * mr, 0, Math.PI * 2);
    g.fill();
  }
}

/** The sea at night, with the moon's path across it. */
export function sea(g: Ctx, w: number, top: number, bottom: number, moonX: number, t: number): void {
  const deep = g.createLinearGradient(0, top, 0, bottom);
  deep.addColorStop(0, '#2f9fb0');
  deep.addColorStop(1, '#0f4666');
  g.fillStyle = deep;
  g.fillRect(0, top, w, bottom - top);
  g.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const y = top + 5 + noise(i) ** 1.5 * (bottom - top),
      near = (y - top) / (bottom - top);
    const onPath = i % 2 === 0;
    const x =
      (onPath ? moonX + (noise(i + 60) - 0.5) * (30 + near * 170) : noise(i + 30) * w) +
      Math.sin(t * 0.03 + i) * 7;
    const len = 6 + near * 24;
    g.strokeStyle = onPath ? '#fff3c4a0' : '#a8ecf04d';
    g.lineWidth = 1.2 + near * 1.8;
    g.beginPath();
    g.moveTo(x - len, y);
    g.quadraticCurveTo(x, y - 2.5, x + len, y);
    g.stroke();
  }
}
