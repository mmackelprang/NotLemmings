// Sky, sea and hills, drawn for this game. What each place looks like is in src/themes.
import type { Ctx } from './characters.ts';
import { noise } from './paint.ts';

/** The moon or the sun, which crosses the sky as time passes. */
export interface Light {
  color: string;
  halo: string;
  /** Craters, if it is a moon. */
  marks?: string;
  /** Its colour as it sinks out of sight. Left out, it stays up. */
  sets?: string;
}

/** What makes one world look different from another. */
export interface Look {
  sky: readonly [top: string, bottom: string];
  /** The sky that takes over in the second half of the level. */
  later: readonly [top: string, bottom: string];
  light: Light;
  /** The stars fade towards morning, or come out towards night. Left out, there are none. */
  stars?: 'fade' | 'come out';
  /** Lies between the sky and the hills, from `top` to `bottom`. `x` is where the light is. */
  far: (g: Ctx, w: number, top: number, bottom: number, x: number, t: number) => void;
  /** The hills behind, from far to near. */
  hills: readonly [string, string, string];
  /** The pale edge along every surface. */
  rim: string;
  /** Fills the land with its material. */
  paint: (g: Ctx, w: number) => void;
  /** Something of its own standing on a hill, with its foot at (0, 0) and about 1 high. `i` varies it. */
  skyline?: (g: Ctx, i: number) => void;
}

/**
 * Everything behind the land. `late` runs from 0 to 1 as the time runs out: the moon or the sun
 * crosses the sky, and then the sky changes. `drift` is how far the view has moved, in page pixels.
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
    dawn.addColorStop(0, look.later[0]);
    dawn.addColorStop(1, look.later[1]);
    g.fillStyle = dawn;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = '#fff6d8';
  const starry = look.stars === 'fade' ? 1 - late * 0.8 : look.stars ? Math.max(0, late * 2 - 1) : 0;
  for (let i = 0; i < 70 && starry > 0; i++) {
    g.globalAlpha = (0.35 + 0.5 * Math.abs(Math.sin(i + t * 0.02))) * starry;
    g.beginPath();
    g.arc(noise(i) * w, noise(i + 200) * h * 0.75, 0.7 + noise(i + 40) * 1.4, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  const mx = w * (0.14 + late * 0.72);
  const mr = Math.min(w, h) * 0.085;
  // High enough to stay whole on a short, wide phone.
  const high = Math.max(mr + 6, h * 0.2 - Math.sin(late * Math.PI) * h * 0.09 + 14);
  const { sets } = look.light;
  const my = sets ? high + (h * 0.5 + mr * 1.2 - high) * late ** 2 : high;
  shine(g, look.light, mx, my, mr);
  if (sets) {
    g.globalAlpha = late;
    shine(g, { color: sets, halo: sets }, mx, my, mr);
    g.globalAlpha = 1;
  }

  look.far(g, w, h * 0.5, h, mx, t);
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

export function shine(g: Ctx, light: Light, mx: number, my: number, mr: number): void {
  const halo = g.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2);
  halo.addColorStop(0, `${light.halo}55`);
  halo.addColorStop(1, `${light.halo}00`);
  g.fillStyle = halo;
  g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
  g.fillStyle = light.color;
  g.beginPath();
  g.arc(mx, my, mr, 0, Math.PI * 2);
  g.fill();
  if (!light.marks) return;
  g.fillStyle = light.marks;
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
