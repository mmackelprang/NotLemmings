// Sky, sea and hills, drawn for this game. What each place looks like is in src/themes.
import type { Ctx } from './characters.ts';
import type { Growth } from './growth.ts';
import type { Landmark, Tones } from './landmarks.ts';
import type { Mover } from './movers.ts';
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
  /** From top to bottom. */
  sky: readonly string[];
  /** The sky that takes over in the second half of the level. */
  later: readonly string[];
  /** Patches of colour in the sky, and then the clouds: their light tops and their undersides. */
  washes: readonly string[];
  clouds: readonly [string, string];
  light: Light;
  /** The stars fade towards morning, or come out towards night. Left out, there are none. */
  stars?: 'fade' | 'come out';
  /** Lies between the sky and the hills, from `top` to `bottom`. `x` is where the light is. */
  far: (g: Ctx, w: number, top: number, bottom: number, x: number, t: number) => void;
  /** The hills behind, from far to near, each with the colour of its top and of its foot. */
  hills: readonly [Slope, Slope, Slope];
  /** Dots the hills. */
  strew: Growth;
  /** The pale edge along every surface, and the thick layer under it. */
  rim: string;
  turf: string;
  /** Fills the land with its material. */
  paint: (g: Ctx, w: number) => void;
  /** What grows on the land, and what hangs beneath it. */
  tufts: Growth;
  hangs: Growth;
  /** Something of its own standing on a hill, with its foot at (0, 0) and about 1 high. `i` varies it. */
  skyline?: (g: Ctx, i: number) => void;
}

/** What makes one level look different from the others in its world. */
export interface Scene {
  landmark: Landmark;
  /** How far across the page it stands, from 0 to 1. */
  at: number;
  size: number;
  movers: readonly Mover[];
}

export type Slope = readonly [top: string, foot: string];

/** Soft things such as clouds are painted this small and stretched, which saves memory and hides nothing. */
const SOFT = 0.5;
/** The sky and the clouds reach this far down the page. Whatever is `far` covers the rest. */
const SKY = 0.62;
const CLOUDS = 0.48;
/** How much the hills move for each step of the view, from far to near. */
const PARALLAX = [0.12, 0.26, 0.4];
/** The landmark is further off than any hill. */
const LANDMARK_DRIFT = 0.08;
/** Where the landmark stands on the page, unless the land there is higher. */
const FOOT = 0.61;
/** Pale with distance, so nobody takes it for land and the crowd stands out. */
const HAZE = 0.3;
/** The clouds hardly move with it, but they drift by themselves. */
const CLOUD_DRIFT = 0.05;

function layer(w: number, h: number, fine: number, paint: (g: Ctx) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(w * fine));
  canvas.height = Math.max(1, Math.ceil(h * fine));
  const g = canvas.getContext('2d');
  if (g) {
    g.scale(fine, fine);
    paint(g);
  }
  return canvas;
}

function down(g: Ctx, top: number, bottom: number, colors: readonly string[]): CanvasGradient {
  const blend = g.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => {
    blend.addColorStop(i / Math.max(1, colors.length - 1), color);
  });
  return blend;
}

/** Somewhere between two colours, each written as #rrggbb. */
export function blend(a: string, b: string, part: number): string {
  const of = (color: string, i: number): number => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) => Math.round(of(a, i) + (of(b, i) - of(a, i)) * part));
  return `#${mixed.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Everything behind the land. The sky, clouds and hills are painted once for each size of page and then
 * only moved about, so they can be rich without slowing a phone down.
 */
export class Backdrop {
  private readonly look: Look;
  private readonly w: number;
  private readonly h: number;
  private readonly sky: HTMLCanvasElement;
  private readonly later: HTMLCanvasElement;
  private readonly clouds: HTMLCanvasElement;
  private readonly scene: Scene | undefined;
  private readonly tones: Tones;
  /** How high the landmark is, and where it stands, in page pixels. */
  private readonly big: number;
  private readonly foot: number;
  /** Sets the hills and the clouds of one level apart from those of another. */
  private readonly seed: number;
  private readonly hills: readonly { picture: HTMLCanvasElement; top: number; wide: number; tall: number }[];

  /**
   * `ground` gives how far down the page the land is solid from, between two places across it. The
   * landmark stands no lower, or land would hide it.
   * `roam` is how far the view can move, in page pixels. Without a `scene` there are only sky and clouds.
   */
  constructor(
    look: Look,
    w: number,
    h: number,
    pixels: number,
    roam = 0,
    scene?: Scene,
    ground?: (from: number, to: number) => number,
  ) {
    this.look = look;
    this.w = w;
    this.h = h;
    this.scene = scene;
    // Wide things must still fit on a narrow page.
    this.big = scene ? Math.min(h * 0.3, w * 0.42) * scene.size : 0;
    this.foot = h * FOOT;
    if (scene && ground) {
      const [x, half] = [w * scene.at, this.big * 0.6];
      // Set into the land a little, so no gap shows.
      this.foot = Math.min(this.foot, Math.max(h * 0.3, ground(x - half, x + half) + h * 0.02));
    }
    this.seed = scene ? Math.round(scene.at * 100 + scene.size * 1000) : 0;
    const [crest, foot] = look.hills[0];
    const haze = look.sky[look.sky.length - 2];
    this.tones = {
      body: blend(crest, haze, HAZE),
      shade: blend(blend(crest, foot, 0.6), haze, HAZE),
      glow: blend(look.light.color, haze, 0.15),
    };
    this.sky = layer(w, h * SKY, SOFT, (g) => {
      this.paintSky(g, look.sky);
    });
    this.later = layer(w, h * SKY, SOFT, (g) => {
      this.paintSky(g, look.later);
    });
    this.clouds = layer(w, h * CLOUDS, SOFT, (g) => {
      this.paintClouds(g);
    });
    this.hills = (scene ? look.hills : []).map((slope, k) => {
      const wide = w + roam * PARALLAX[k];
      // Only the part that no nearer hill covers
      const top = h * (k < 2 && look.skyline ? 0.28 + k * 0.12 : 0.57 + k * 0.09);
      const tall = Math.min(h, h * (0.85 + k * 0.09)) - top;
      const picture = layer(wide, tall, Math.min(pixels, 1.5), (g) => {
        g.translate(0, -top);
        this.paintHill(g, slope, k, wide);
      });
      return { picture, top, wide, tall };
    });
  }

  fits(look: Look, w: number, h: number): boolean {
    return this.look === look && this.w === w && this.h === h;
  }

  /** Gives the memory back. */
  dispose(): void {
    for (const canvas of [this.sky, this.later, this.clouds, ...this.hills.map(({ picture }) => picture)])
      canvas.width = canvas.height = 0;
  }

  /**
   * `late` runs from 0 to 1 as the time runs out: the moon or the sun crosses the sky, and then the
   * sky changes. `drift` is how far the view has moved, in page pixels.
   */
  draw(g: Ctx, late: number, drift: number, t: number): void {
    const { look, w, h } = this;
    const mx = w * (0.14 + late * 0.72);
    const mr = Math.min(w, h) * 0.085;
    // High enough to stay whole on a short, wide phone.
    const high = Math.max(mr + 6, h * 0.2 - Math.sin(late * Math.PI) * h * 0.09 + 14);
    const { sets } = look.light;
    const my = sets ? high + (h * 0.5 + mr * 1.2 - high) * late ** 2 : high;
    this.drawSky(g, late, drift, t, () => {
      shine(g, look.light, mx, my, mr);
      if (!sets) return;
      g.globalAlpha = late;
      shine(g, { color: sets, halo: sets }, mx, my, mr);
      g.globalAlpha = 1;
    });
    look.far(g, w, h * 0.5, h, mx, t);
    if (this.scene) this.drawScene(g, this.scene, drift, t);
    this.hills.forEach(({ picture, top, wide, tall }, k) => {
      g.drawImage(picture, -drift * PARALLAX[k], top, wide, tall);
    });
  }

  private drawScene(g: Ctx, { landmark, at, movers }: Scene, drift: number, t: number): void {
    const { w, h, big, tones } = this;
    g.save();
    g.translate(w * at - drift * LANDMARK_DRIFT, this.foot);
    g.scale(big, big);
    landmark(g, tones, t);
    g.restore();
    for (const mover of movers) {
      g.save();
      mover(g, w, h, t, tones);
      g.restore();
    }
  }

  /** Sky, stars, whatever shines, and the clouds passing in front of it. `cloudy` thins them out. */
  drawSky(g: Ctx, late: number, drift: number, t: number, light: () => void, cloudy = 1): void {
    const { look, w, h } = this;
    g.drawImage(this.sky, 0, 0, w, h * SKY);
    if (late > 0.5) {
      g.globalAlpha = Math.min(1, (late - 0.5) * 1.6);
      g.drawImage(this.later, 0, 0, w, h * SKY);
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
    light();
    g.globalAlpha = cloudy;
    const past = (t * 0.06 + drift * CLOUD_DRIFT) % w;
    g.drawImage(this.clouds, -past, 0, w, h * CLOUDS);
    g.drawImage(this.clouds, w - past, 0, w, h * CLOUDS);
    g.globalAlpha = 1;
  }

  private paintSky(g: Ctx, colors: readonly string[]): void {
    const { w, h, look } = this;
    g.fillStyle = down(g, 0, h * 0.72, colors);
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [noise(i + 610 + this.seed) * w, noise(i + 630 + this.seed) * h * 0.6];
      const r = (0.18 + noise(i + 650) * 0.22) * Math.max(w, h);
      const color = look.washes[i % look.washes.length];
      g.save();
      g.translate(x, y);
      g.rotate(-0.25);
      g.scale(1, 0.4);
      const patch = g.createRadialGradient(0, 0, 0, 0, 0, r);
      patch.addColorStop(0, `${color}66`);
      patch.addColorStop(1, `${color}00`);
      g.fillStyle = patch;
      g.fillRect(-r, -r, 2 * r, 2 * r);
      g.restore();
    }
  }

  /** Clouds that leave on the left come back on the right, so each is painted across the join as well. */
  private paintClouds(g: Ctx): void {
    const { w, h, look } = this;
    const unit = Math.min(w, h * 1.4) * 0.1;
    const many = Math.max(4, Math.round(w / 210));
    for (let i = 0; i < many; i++) {
      const x = ((i + noise(i + 700 + this.seed) * 0.7) / many) * w;
      const y = h * (0.09 + noise(i + 720 + this.seed) * 0.33);
      const size = unit * (0.55 + noise(i + 740) * 0.7);
      for (const over of [-w, 0, w]) {
        // Flat below, heaped above.
        for (const [color, lift] of [
          [look.clouds[1], 0],
          [look.clouds[0], 0.13],
        ] as const) {
          g.fillStyle = color;
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const px = x + over + (k - 2.5) * size * 0.52;
            const r = size * (0.62 - Math.abs(k - 2.5) * 0.15 + noise(i * 6 + k) * 0.14) * (1 - lift);
            const py = y - r * 0.42 - lift * size;
            g.moveTo(px + r, py);
            g.ellipse(px, py, r, r * 0.55, 0, 0, Math.PI * 2);
          }
          g.fill();
        }
      }
    }
  }

  private paintHill(g: Ctx, [crest, foot]: Slope, k: number, wide: number): void {
    const { h, look } = this;
    const height = (x: number): number => {
      const u = x / (190 + k * 55) + k * 2.1 + this.seed;
      const lumps = Math.sin(x / 17 + k) * 0.05 + Math.sin(x / 7.3 + k * 3) * 0.03;
      return h * (0.66 + k * 0.09) - (Math.sin(u) + Math.sin(u * 2.3 + 1) * 0.4 + lumps) * h * 0.05;
    };
    if (k < 2 && look.skyline) {
      const gap = 250 + k * 90;
      const size = Math.min(h * 0.24, 130) * (1 - k * 0.2);
      for (let i = -1; i * gap < wide + gap; i++) {
        const x = (i + 0.3 + noise(i * 3 + k + 900 + this.seed) * 0.4) * gap;
        g.save();
        // Set into the hill a little, so no gap shows on a slope.
        g.translate(x, height(x) + size * 0.12);
        g.scale(size, size);
        g.fillStyle = g.strokeStyle = down(g, -1, 0.1, [crest, foot]);
        look.skyline(g, Math.abs(i) + k);
        g.restore();
      }
    }
    const crestLine = (): void => {
      for (let x = -12; x <= wide + 12; x += 6) g.lineTo(x, height(x));
    };
    g.save();
    g.beginPath();
    crestLine();
    g.lineTo(wide + 12, h);
    g.lineTo(-12, h);
    g.clip();
    g.fillStyle = down(g, h * (0.6 + k * 0.09), h * (0.86 + k * 0.07), [crest, foot]);
    g.fillRect(0, 0, wide, h);
    // Broad patches of light and shade that follow the slope
    for (let i = 0; i < wide / 26; i++) {
      const x = noise(i + k * 90 + 60) * wide;
      const y = height(x) + noise(i + k * 70 + 300) * h * 0.24;
      const r = 26 + noise(i + 81) * 60;
      g.fillStyle = `${i % 3 === 0 ? look.washes[i % look.washes.length] : i % 3 === 1 ? crest : foot}2e`;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.24, Math.sin(x / 90) * 0.12, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    g.strokeStyle = `${look.washes[0]}55`;
    g.lineWidth = 2;
    g.beginPath();
    crestLine();
    g.stroke();
    // Paler and smaller further off
    g.globalAlpha = 0.42 + k * 0.14;
    const size = (0.8 + k * 0.45) * Math.max(0.8, h / 700);
    for (let i = 0; i < wide / (13 + k * 5); i++) {
      const x = noise(i + k * 50 + 5) * wide;
      const y = height(x) + noise(i + k * 40 + 505) ** 1.5 * h * 0.2;
      g.save();
      g.translate(x, y + 1);
      g.scale(size, size);
      look.strew(g, i);
      g.restore();
    }
    g.globalAlpha = 1;
  }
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

/** The sea, in bands of these colours from the horizon down, with the light's path across it. */
export function sea(colors: readonly string[], path: string, glint: string): Look['far'] {
  return (g, w, top, bottom, lightX, t) => {
    g.fillStyle = down(g, top, top + (bottom - top) * 0.6, colors);
    g.fillRect(0, top, w, bottom - top);
    // Long swells, each catching a little light
    for (let i = 0; i < 9; i++) {
      const y = top + (bottom - top) * (0.04 + (i / 9) ** 1.4 * 0.5);
      g.strokeStyle = `${colors[i % 2 ? 0 : colors.length - 1]}66`;
      g.lineWidth = 1.5 + i * 0.7;
      g.beginPath();
      for (let x = 0; x <= w + 20; x += 20)
        g.lineTo(x, y + Math.sin(x * 0.02 + i * 2 + t * 0.02) * (1 + i * 0.4));
      g.stroke();
    }
    g.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const y = top + 5 + noise(i) ** 1.5 * (bottom - top),
        near = (y - top) / (bottom - top);
      const onPath = i % 2 === 0;
      const x =
        (onPath ? lightX + (noise(i + 60) - 0.5) * (30 + near * 170) : noise(i + 30) * w) +
        Math.sin(t * 0.03 + i) * 7;
      const len = 6 + near * 24;
      g.strokeStyle = onPath ? path : glint;
      g.lineWidth = 1.2 + near * 1.8;
      g.beginPath();
      g.moveTo(x - len, y);
      g.quadraticCurveTo(x, y - 2.5, x + len, y);
      g.stroke();
    }
  };
}

/** Open country between the sky and the hills, with dry grass blowing in the wind. */
export function plain(near: string, distant: string, blade: string): Look['far'] {
  return (g, w, top, bottom, _x, t) => {
    const land = g.createLinearGradient(0, top, 0, bottom);
    land.addColorStop(0, distant);
    land.addColorStop(1, near);
    g.fillStyle = land;
    g.beginPath();
    g.moveTo(0, bottom);
    for (let x = 0; x <= w + 16; x += 16)
      g.lineTo(x, top + Math.sin(x * 0.006) * 7 + Math.sin(x * 0.017 + 2) * 3);
    g.lineTo(w + 16, bottom);
    g.fill();
    g.strokeStyle = blade;
    g.lineCap = 'round';
    for (let i = 0; i < 80; i++) {
      const y = top + 12 + noise(i) * (bottom - top) * 0.5;
      const x = noise(i + 30) * w;
      const size = 4 + ((y - top) / (bottom - top)) * 18;
      const wind = Math.sin(t * 0.03 + x * 0.02) * size * 0.16;
      g.lineWidth = 0.8 + size * 0.06;
      g.beginPath();
      for (const lean of [-0.35, 0, 0.35]) {
        g.moveTo(x, y);
        g.quadraticCurveTo(x + lean * size * 0.4, y - size * 0.6, x + lean * size + wind, y - size);
      }
      g.stroke();
    }
  };
}
