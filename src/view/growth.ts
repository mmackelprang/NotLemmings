// Small things that grow on the land, hang under it and dot the hills. Drawn for this game.
// Each stands on, or hangs from, (0, 0) and is up to about 14 units long. `i` varies it.
import { blob, line, type Ctx } from './characters.ts';
import { noise } from './paint.ts';

export type Growth = (g: Ctx, i: number) => void;

/** Grass, long or short. */
export function blades(colors: readonly string[], high: number): Growth {
  return (g, i) => {
    const many = 4 + (i % 3);
    for (let k = 0; k < many; k++) {
      const x = (k - (many - 1) / 2) * 1.7;
      const lean = (noise(i * 9 + k) - 0.5) * high * 0.9 + x * 0.35;
      const up = high * (0.55 + noise(i * 5 + k) * 0.45);
      g.fillStyle = colors[(i + k) % colors.length];
      g.beginPath();
      g.moveTo(x - 0.7, 1);
      g.quadraticCurveTo(x + lean * 0.2 - 0.4, -up * 0.6, x + lean, -up);
      g.quadraticCurveTo(x + lean * 0.4 + 0.7, -up * 0.5, x + 0.8, 1);
      g.fill();
    }
  };
}

/** Pebbles in a little heap. */
export function stones(colors: readonly string[], size = 2.2): Growth {
  return (g, i) => {
    for (let k = 0; k < 2 + (i % 2); k++) {
      const r = size * (0.6 + noise(i * 7 + k) * 0.5);
      const x = (k - 0.8) * size * 1.5;
      blob(g, x, 0.4 - r * 0.5, r * 1.25, r * 0.85, colors[(i + k) % colors.length], noise(i + k) - 0.5);
      blob(g, x - r * 0.3, 0.2 - r * 0.85, r * 0.5, r * 0.22, '#ffffff40');
    }
  };
}

/** Soft stalks with a round tip, like polyps or toadstools. */
export function stalks(stem: string, tips: readonly string[], high: number): Growth {
  return (g, i) => {
    for (let k = 0; k < 3; k++) {
      const up = high * (0.5 + noise(i * 3 + k) * 0.5);
      const x = (k - 1) * 2.6 + noise(i + k) - 0.5;
      const lean = (k - 1) * 1.1;
      line(g, stem, 1.1, x, 1, x + lean * 0.4, -up * 0.6, x + lean, -up);
      blob(g, x + lean, -up, 1.5, 1.2, tips[(i + k) % tips.length]);
    }
  };
}

/** Vines, roots or weed, with leaves if they have a colour. */
export function strands(stem: string, long: number, leaf?: string): Growth {
  return (g, i) => {
    g.lineCap = 'round';
    for (let k = 0; k < 1 + (i % 3); k++) {
      const x = (k - (i % 3) / 2) * 3.4;
      const down = long * (0.4 + noise(i * 11 + k) * 0.6);
      const sway = (noise(i * 4 + k) - 0.5) * 7;
      g.strokeStyle = stem;
      g.lineWidth = 1.1;
      g.beginPath();
      g.moveTo(x, -1);
      g.bezierCurveTo(x + sway, down * 0.35, x - sway * 0.6, down * 0.7, x + sway * 0.4, down);
      g.stroke();
      if (!leaf) continue;
      for (let y = 7; y < down; y += 2.4) {
        const side = Math.round(y / 2.4) % 2 ? 1 : -1;
        blob(g, x + side * 1.3, y, 1.7, 0.9, leaf, side * 0.6);
      }
    }
  };
}

/** Teeth of stone. */
export function teeth(colors: readonly string[], long: number): Growth {
  return (g, i) => {
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 4.4;
      const down = long * (0.45 + noise(i * 13 + k) * 0.55);
      const half = 1.8 + noise(i * 3 + k) * 1.3;
      g.fillStyle = colors[(i + k) % colors.length];
      g.beginPath();
      g.moveTo(x - half, -1);
      g.quadraticCurveTo(x - half * 0.5, down * 0.6, x, down);
      g.quadraticCurveTo(x + half * 0.7, down * 0.5, x + half, -1);
      g.fill();
    }
  };
}

/** A round bush or clump, light on top. */
export function clumps(dark: string, light: string, size: number): Growth {
  return (g, i) => {
    for (const [x, y, r] of [
      [-0.8, -0.35, 0.6],
      [0.75, -0.3, 0.55],
      [0, -0.65, 0.75],
    ] as const) {
      const s = size * (0.75 + noise(i) * 0.5);
      blob(g, x * s, y * s, r * s, r * s * 0.85, dark);
      blob(g, (x - 0.12) * s, (y - 0.2) * s, r * s * 0.65, r * s * 0.45, light);
    }
  };
}

/** Takes turns between a few kinds. */
export function mixed(...kinds: readonly Growth[]): Growth {
  return (g, i) => {
    kinds[i % kinds.length](g, i);
  };
}
