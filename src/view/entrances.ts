// Where the animals come from, one for each theme. All drawn for this game.
// Each opens towards the right, and they drop out at (0, 0). `open` runs from 0 to 1.
import { blob, line, type Ctx } from './characters.ts';
import { noise } from './paint.ts';

export type Entrance = (g: Ctx, t: number, open: number) => void;

/** High enough to leave the top of the tallest screen, in units. */
const UP = 1000;

/** Two long stems from above the top of the page, down to (x, y). */
function stems(
  g: Ctx,
  t: number,
  at: readonly (readonly [number, number])[],
  stem: string,
  leaf: string,
): void {
  for (const [i, [x, y]] of at.entries()) {
    const sway = (up: number): number => Math.sin(up * 0.045 + i * 2 + t * 0.015) * Math.min(4, up * 0.08);
    g.strokeStyle = stem;
    g.lineWidth = 1.7;
    g.lineCap = 'round';
    g.beginPath();
    for (let up = 0; up <= UP; up += 10) g.lineTo(x + sway(up), y - up);
    g.stroke();
    for (let up = 9 + i * 4, k = 0; up < UP; up += 11, k++) {
      const side = k % 2 ? 1 : -1;
      blob(g, x + sway(up) + side * 3.2, y - up, 3.7, 1.7, leaf, side * -0.5);
    }
  }
}

/** A great clam, hung on strands of weed. It yawns, and they slide off its lower lip. */
export const clam: Entrance = (g, t, open) => {
  stems(
    g,
    t,
    [
      [-29, -27],
      [-16, -36],
    ],
    '#2f7d62',
    '#4fae7c',
  );
  g.save();
  g.translate(-32, -20);
  g.rotate(Math.sin(t * 0.03) * 0.03);
  const valve = (angle: number, way: 1 | -1, outer: string, rib: string, inner?: string): void => {
    g.save();
    g.rotate(angle);
    g.scale(1, way);
    g.fillStyle = outer;
    g.beginPath();
    g.moveTo(-3, 1);
    g.bezierCurveTo(-3, -13, 10, -20, 21, -17);
    // A wavy lip
    for (const [x, y] of [
      [27, -15],
      [31.5, -10.5],
      [34.5, -5.5],
      [36, 0],
    ])
      g.quadraticCurveTo(x + 1.6, y - 4.4, x, y);
    g.quadraticCurveTo(16, 3, -3, 1);
    g.fill();
    for (const [x, y] of [
      [13, -15.5],
      [21, -14],
      [27, -9.6],
      [31, -4.4],
    ])
      line(g, rib, 1.3, 0, -1, x * 0.55, y * 0.72, x, y);
    if (inner) blob(g, 17, 0.4, 17, 2.4, inner);
    g.restore();
  };
  // The soft, glowing inside
  g.fillStyle = '#7a2f58';
  g.beginPath();
  g.moveTo(-1, 0);
  g.arc(0, 0, 29, -0.06 - open * 0.5, 0.06 + open * 0.42);
  g.fill();
  if (open > 0.2) {
    const glow = g.createRadialGradient(13, 0, 1, 13, 0, 17);
    glow.addColorStop(0, '#ffe3f0cc');
    glow.addColorStop(1, '#ffe3f000');
    g.fillStyle = glow;
    g.beginPath();
    g.moveTo(0, 0);
    g.arc(0, 0, 28, -0.45 * open, 0.4 * open);
    g.fill();
    blob(g, 12, 1.4, 3.6 * open, 3.6 * open, '#fff6f0');
    blob(g, 11, 0.3, 1.2 * open, 0.9 * open, '#ffffff');
  }
  valve(0.05 + open * 0.42, -1, '#e8788f', '#ffc2c4', '#ffb9c9');
  valve(-0.05 - open * 0.5, 1, '#ff98a2', '#ffd9d3', '#f7a0b8');
  blob(g, -2, 0, 4, 4.6, '#c95a78');
  g.restore();
};

/** A hollow log slung on vines. It tips, and they slide out. */
export const log: Entrance = (g, t, open) => {
  g.save();
  g.translate(-19, -14);
  g.rotate(-0.16 + open * 0.6 + Math.sin(t * 0.03) * 0.02);
  const ends = [-13, 12].map((x) => {
    const a = -0.16 + open * 0.6;
    return [Math.cos(a) * x - 19, Math.sin(a) * x - 22] as const;
  });
  g.restore();
  stems(g, t, ends, '#4f7a35', '#7fb84e');
  g.save();
  g.translate(-19, -14);
  g.rotate(-0.16 + open * 0.6 + Math.sin(t * 0.03) * 0.02);
  g.fillStyle = '#8a5a34';
  g.beginPath();
  g.moveTo(-23, -8);
  g.bezierCurveTo(-12, -11, 8, -8, 21, -9.6);
  g.lineTo(21, 9.6);
  g.bezierCurveTo(6, 8, -10, 11.4, -23, 8);
  g.bezierCurveTo(-27, 4, -27, -4, -23, -8);
  g.fill();
  for (const [y, color] of [
    [-5.6, '#a8713f'],
    [-1.6, '#6d4426'],
    [2, '#a8713f'],
    [5.8, '#6d4426'],
  ] as const)
    line(g, color, 1.2, -21, y * 0.9, -8, y * 1.15, 4, y * 0.95, 17, y * 1.1);
  // Moss along the top, a stub of a branch and two toadstools
  g.fillStyle = '#86b84a';
  g.beginPath();
  g.moveTo(-22, -7.4);
  for (let x = -22; x <= 16; x += 4) g.quadraticCurveTo(x + 2, -5 + noise(x + 40) * 4, x + 4, -7.8);
  g.quadraticCurveTo(0, -12.6, -22, -7.4);
  g.fill();
  line(g, '#8a5a34', 3.4, -9, 7, -12, 13);
  for (const x of [-4, 1.5]) {
    line(g, '#fff1d6', 1.4, x, -9, x, -12);
    blob(g, x, -12.6, 2.9, 1.8, '#ff7466');
  }
  // The open end
  blob(g, 21, 0, 4.6, 9.8, '#d9a066');
  blob(g, 21.4, 0, 3.5, 7.9, '#3a2116');
  // A big leaf hangs over it, and lifts as they come out
  g.translate(21, -9);
  g.rotate(-open * 2.1);
  blob(g, 1, 9.4, 5, 10.6, '#5fa83f');
  blob(g, 2, 8.4, 2.9, 8.2, '#86c95a');
  line(g, '#3f7d30', 0.9, 1, 0, 1.4, 18);
  g.restore();
};

/** A tussock adrift in the air, with a door of stone that rolls aside. */
export const tussock: Entrance = (g, t, open) => {
  g.save();
  g.translate(0, Math.sin(t * 0.04) * 1.2);
  for (let i = 0; i < 9; i++) {
    const x = -20 + i * 5;
    const long = 5 + noise(i + 4) * 9 - Math.abs(x) * 0.12;
    if (Math.abs(x) < 10) continue;
    line(g, '#a8683e', 1.3, x, -8, x + Math.sin(t * 0.03 + i) * 1.2, -4 + long * 0.5, x - 1.4, -2 + long);
  }
  g.fillStyle = '#a35a34';
  g.beginPath();
  g.moveTo(-31, -27);
  g.bezierCurveTo(-31, -13, -21, -3, -11, 1);
  g.quadraticCurveTo(0, 3.4, 11, 1);
  g.bezierCurveTo(21, -3, 31, -13, 31, -27);
  g.bezierCurveTo(16, -35, -14, -35, -31, -27);
  g.fill();
  g.fillStyle = '#c67a48';
  g.beginPath();
  g.moveTo(-29, -26);
  g.bezierCurveTo(-27, -16, -20, -9, -13, -7);
  g.bezierCurveTo(-13, -22, 12, -22, 15, -12);
  g.bezierCurveTo(20, -15, 25, -20, 27, -27);
  g.bezierCurveTo(12, -33, -14, -33, -29, -26);
  g.fill();
  for (const [x, y, r] of [
    [-21, -19, 1.8],
    [19, -21, 1.5],
    [-15, -25, 1.2],
    [23, -14.5, 1.3],
  ] as const)
    blob(g, x, y, r * 1.4, r, '#e9c79a');
  blob(g, 0, -9, 11.6, 11.2, '#7c4326');
  blob(g, 0, -8.6, 9.8, 9.8, '#33181a');
  // The door
  g.save();
  g.translate(open * 19, -8.6 + open * 1.5);
  g.rotate(open * 2.2);
  blob(g, 0, 0, 10, 9.7, '#a98d88');
  blob(g, -2, -2.4, 6.6, 5.4, '#c6aca2');
  line(g, '#8a6f6d', 1, 2, 3, 4.4, 0.6, 6.4, 1.4);
  g.restore();
  for (let i = 0; i < 26; i++) {
    const x = -30 + i * 2.4;
    const y = -26 - (1 - (x / 31) ** 2) * 6;
    const lean = Math.sin(t * 0.03 + x * 0.2) * 1.2 + (noise(i) - 0.5) * 4;
    line(g, ['#c9b04e', '#e6cf6c', '#9caf4c'][i % 3], 1.4, x, y + 2, x + lean, y - 4 - noise(i + 9) * 5);
  }
  g.restore();
};
