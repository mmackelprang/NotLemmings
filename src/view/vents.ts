// What a blowhole looks like for each animal. Drawn for this game. The mouth is at (0, 0) on the land,
// and `high` is how far up there is before something is in the way, in units.
import { TOSS_HIGH } from '../sim/index.ts';
import { blob, line, type Ctx } from './characters.ts';
import { noise } from './paint.ts';

export type Vent = (g: Ctx, t: number, high: number) => void;

/** Drops, puffs or dust going up and falling back, over a faint column that shows how high it reaches. */
function column(
  g: Ctx,
  t: number,
  high: number,
  wide: number,
  color: string,
  drops: readonly string[],
): void {
  if (high < 4) return;
  const glow = g.createLinearGradient(0, 0, 0, -high);
  glow.addColorStop(0, `${color}b0`);
  glow.addColorStop(0.7, `${color}58`);
  glow.addColorStop(1, `${color}${high < TOSS_HIGH ? '58' : '00'}`);
  g.fillStyle = glow;
  g.beginPath();
  g.moveTo(-wide * 0.5, 0);
  for (let y = 0; y <= high; y += 6)
    g.lineTo(-wide * (0.5 + (y / TOSS_HIGH) * 0.6) + Math.sin(y * 0.2 - t * 0.25) * 0.9, -y);
  for (let y = high; y >= 0; y -= 6)
    g.lineTo(wide * (0.5 + (y / TOSS_HIGH) * 0.6) + Math.sin(y * 0.23 - t * 0.25 + 2) * 0.9, -y);
  g.fill();
  for (let i = 0; i < 9; i++) {
    const k = (t * 0.022 + noise(i + 11)) % 1;
    const up = Math.sin(k * Math.PI * 0.62) * high * (0.75 + noise(i) * 0.25);
    const out = (noise(i + 5) - 0.5) * wide * (0.8 + k * 2.6);
    g.globalAlpha = 1 - k * 0.8;
    blob(g, out, -up, 0.9 + noise(i + 3) * 1.1, 1 + noise(i + 7) * 1.3, drops[i % drops.length]);
  }
  g.globalAlpha = 1;
}

/** Sea water forced up through a hole in the rock. */
export const spout: Vent = (g, t, high) => {
  column(g, t, high, 8, '#c8f4ff', ['#ffffff', '#a8e8ff', '#dffaff']);
  for (const [x, r, c] of [
    [-7, 3.2, '#4c5c78'],
    [7, 3.4, '#4c5c78'],
    [-4.6, 2.2, '#7f93b0'],
    [4.8, 2, '#7f93b0'],
  ] as const)
    blob(g, x, -0.6, r, r * 0.55, c);
  blob(g, 0, -0.3, 4.6, 1.3, '#e8fcff');
};

/** Hot water and steam, out of a rim of coloured crust. */
export const geyser: Vent = (g, t, high) => {
  for (let i = 0; i < 4 && high > 10; i++) {
    const k = (t * 0.008 + i / 4) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.35;
    blob(g, Math.sin(k * 5 + i * 2) * 5, -k * Math.min(high - 4, 60), 3 + k * 6, 2.4 + k * 4, '#ffffff');
  }
  g.globalAlpha = 1;
  column(g, t, high, 7, '#e8fffa', ['#ffffff', '#c8fff0', '#fff4d0']);
  blob(g, 0, 0, 9.5, 2.2, '#ff9a3c');
  blob(g, 0, -0.5, 7.2, 1.7, '#ffe07a');
  blob(g, 0, -0.8, 5, 1.2, '#4fd8d0');
};

/** Wind out of a deep crack, thick with dust and seeds. */
export const windHole: Vent = (g, t, high) => {
  column(g, t, high, 9, '#ffe6b8', ['#fff2d8', '#e8b878', '#ffd890']);
  for (let y = 8; y < high - 2; y += 11) {
    const turn = t * 0.2 + y * 0.35;
    const half = 3 + (y / TOSS_HIGH) * 5;
    g.globalAlpha = 0.55 * (1 - y / (TOSS_HIGH + 20));
    line(
      g,
      '#fff6e2',
      0.9,
      Math.cos(turn) * half,
      -y,
      Math.cos(turn + 1) * half * 0.6,
      -y - 1.8,
      -Math.cos(turn) * half * 0.4,
      -y - 1.2,
    );
  }
  g.globalAlpha = 1;
  blob(g, 0, -0.3, 6, 1.5, '#5d2f2a');
  for (const [x, turn] of [
    [-8, -0.3],
    [8, 0.3],
  ] as const) {
    blob(g, x, -1.2, 3, 1.8, '#d89a6a', turn);
    blob(g, x * 0.95, -1.8, 1.6, 0.7, '#f4c898', turn);
  }
};
