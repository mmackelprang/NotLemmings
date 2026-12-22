// Sky, sea and sand, drawn for this game.
import { HEIGHT, type Level } from '../sim/index.ts';
import type { Ctx } from './characters.ts';

/** What makes one world look different from another. */
export interface Look {
  sky: readonly [top: string, bottom: string];
  /** The hills behind, from far to near. */
  hills: readonly [string, string, string];
  /** The pale edge along every surface. */
  rim: string;
  /** Fills the land with its material. */
  paint: (g: Ctx, w: number) => void;
}

const MOONLIGHT_BEACH: Look = {
  sky: ['#0b2545', '#2a7f95'],
  hills: ['#1a5a73', '#17506a', '#123f58'],
  rim: '#ffeec4',
  paint: sand,
};

/** Coral Caves and Sandcastle Bay get their own looks in task 4.1. */
export function lookOf(_world: Level['world']): Look {
  return MOONLIGHT_BEACH;
}

/** A fixed scatter of numbers from 0 to 1, so nothing jumps about between frames. */
export function noise(i: number): number {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5;
  return v - Math.floor(v);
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
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w + 12; x += 12) {
      const u = (x + shift) / (190 + k * 55) + k * 2.1;
      g.lineTo(x, h * (0.66 + k * 0.09) - (Math.sin(u) + Math.sin(u * 2.3 + 1) * 0.4) * h * 0.05);
    }
    g.lineTo(w + 12, h);
    g.fill();
  });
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

export function sand(g: Ctx, w: number): void {
  g.fillStyle = '#e8b973';
  g.fillRect(0, 0, w, HEIGHT);
  ['#f0c988', '#dda55f', '#ebc07c', '#d2965a', '#e2ae6c'].forEach((color, i) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 10; x += 10)
      g.lineTo(x, 34 + i * 56 + Math.sin(x * 0.021 + i * 2) * 9 + Math.sin(x * 0.05 + i) * 3);
    g.lineTo(w + 10, HEIGHT);
    g.fill();
  });
  for (let i = 0; i < w * 0.8; i++) {
    g.fillStyle = i % 3 ? '#b8763d66' : '#fff0ca88';
    g.beginPath();
    g.arc(noise(i) * w, noise(i + 900) * HEIGHT, 0.6 + noise(i + 7) * 0.9, 0, 7);
    g.fill();
  }
  // Buried treasure: shells, starfish and pebbles
  for (let i = 0; i < w / 17; i++) {
    const x = noise(i + 300) * w,
      y = 12 + noise(i + 500) * (HEIGHT - 20),
      r = 4 + noise(i + 2) * 3;
    g.save();
    g.translate(x, y);
    g.rotate(noise(i + 9) * 6);
    if (i % 3 === 0) {
      g.fillStyle = '#fff1e4';
      g.beginPath();
      g.moveTo(0, r);
      g.arc(0, 0, r, 0.35, Math.PI - 0.35, true);
      g.fill();
      g.strokeStyle = '#d98f86';
      g.lineWidth = 0.7;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(0, r * 0.9);
        g.lineTo(k * r * 0.4, -r * 0.8);
        g.stroke();
      }
    } else if (i % 3 === 1) {
      g.fillStyle = '#ff7f5c';
      g.beginPath();
      for (let k = 0; k < 10; k++)
        g.lineTo(
          Math.cos((k * Math.PI) / 5) * (k % 2 ? r * 0.45 : r * 1.15),
          Math.sin((k * Math.PI) / 5) * (k % 2 ? r * 0.45 : r * 1.15),
        );
      g.fill();
    } else {
      g.fillStyle = '#9a8478';
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.65, 0, 0, 7);
      g.fill();
      g.fillStyle = '#c4b2a4';
      g.beginPath();
      g.ellipse(-1, -1, r * 0.5, r * 0.25, 0, 0, 7);
      g.fill();
    }
    g.restore();
  }
}
