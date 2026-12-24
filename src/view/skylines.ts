// What stands on the hills in the fourth and fifth worlds, drawn for this game. Each is one colour, stands
// on (0, 0) and is about 1 high. `i` varies it.
import type { Ctx } from './characters.ts';

function pole(g: Ctx, width: number, ...p: number[]): void {
  g.lineCap = 'round';
  g.lineWidth = width;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}

function patch(g: Ctx, ...p: number[]): void {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.fill();
}

function round(g: Ctx, x: number, y: number, rx: number, ry: number): void {
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}

/** Masts and a hoist, or a shed on the quay. */
export function quay(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  if (i % 3 === 0) {
    g.fillRect(-0.4, -0.38, 0.8, 0.5);
    patch(g, -0.47, -0.36, -0.22, -0.62, 0.22, -0.62, 0.47, -0.36);
    g.fillRect(0.18, -0.8, 0.09, 0.25);
    return;
  }
  for (const [x, high] of [
    [-0.3, 0.82],
    [0.05, 1],
    [0.36, 0.7],
  ]) {
    pole(g, 0.035, x * flip, 0.1, x * flip, -high);
    pole(g, 0.022, (x - 0.13) * flip, -high * 0.72, (x + 0.13) * flip, -high * 0.72);
    pole(g, 0.01, (x - 0.16) * flip, 0, x * flip, -high, (x + 0.16) * flip, 0);
  }
  patch(g, 0.05 * flip, -1, 0.22 * flip, -0.95, 0.05 * flip, -0.9);
}

/** Tall rocks left standing by the sea, one with a nest on it. */
export function seaStacks(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  const high = i % 3 ? 0.95 : 0.7;
  patch(
    g,
    -0.22 * flip,
    0.12,
    -0.17 * flip,
    -high * 0.5,
    -0.2 * flip,
    -high * 0.9,
    -0.05 * flip,
    -high,
    0.12 * flip,
    -high * 0.93,
    0.1 * flip,
    -high * 0.45,
    0.2 * flip,
    0.12,
  );
  patch(g, 0.24 * flip, 0.12, 0.27 * flip, -high * 0.42, 0.37 * flip, -high * 0.5, 0.44 * flip, 0.12);
  if (i % 3 === 0) pole(g, 0.03, -0.16 * flip, -high, 0.1 * flip, -high);
}

/** Round treetops, with one long bare trunk among them. */
export function canopy(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  for (const [x, high, r] of [
    [-0.34, 0.58, 0.22],
    [0.02, 0.88, 0.28],
    [0.38, 0.66, 0.23],
  ]) {
    pole(g, 0.05, x * flip, 0.1, (x + 0.03) * flip, -high);
    round(g, x * flip, -high, r, r * 0.42);
    round(g, (x + 0.05) * flip, -high - 0.09, r * 0.68, r * 0.36);
  }
}

/** Cones of crust, each with a wisp of steam. */
export function cones(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  for (const [x, high, half] of [
    [-0.32, 0.36, 0.3],
    [0.2, 0.55, 0.38],
  ]) {
    patch(
      g,
      (x - half) * flip,
      0.12,
      (x - 0.07) * flip,
      -high,
      (x + 0.07) * flip,
      -high,
      (x + half) * flip,
      0.12,
    );
    g.save();
    g.globalAlpha *= 0.35;
    for (const k of [0, 1, 2, 3])
      round(g, (x + Math.sin(k * 1.5 + i) * 0.05) * flip, -high - 0.1 - k * 0.13, 0.06 + k * 0.025, 0.07);
    g.restore();
  }
}

/** Fat trunks with hardly any leaves, big and little. */
export function bottleTrees(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  for (const [at, s] of i % 3
    ? [[0, 1]]
    : [
        [-0.24, 0.8],
        [0.36, 0.55],
      ]) {
    const x = at * flip;
    g.beginPath();
    g.moveTo(x - 0.17 * s, 0.1);
    g.bezierCurveTo(x - 0.13 * s, -0.2 * s, x - 0.16 * s, -0.5 * s, x - 0.06 * s, -0.64 * s);
    g.lineTo(x + 0.06 * s, -0.64 * s);
    g.bezierCurveTo(x + 0.16 * s, -0.5 * s, x + 0.13 * s, -0.2 * s, x + 0.17 * s, 0.1);
    g.fill();
    for (const [dx, dy] of [
      [-0.38, -0.82],
      [-0.16, -0.98],
      [0.14, -0.96],
      [0.38, -0.8],
    ]) {
      pole(g, 0.035 * s, x, -0.6 * s, x + dx * 0.6 * s, -0.72 * s, x + dx * s, dy * s);
      round(g, x + dx * s, dy * s, 0.12 * s, 0.05 * s);
    }
  }
}

/** Flat-topped rocks and thin pillars. */
export function buttes(g: Ctx, i: number): void {
  const flip = i % 2 ? -1 : 1;
  if (i % 3 === 1) {
    for (const [x, high, half] of [
      [-0.2, 0.9, 0.1],
      [0.14, 0.62, 0.09],
    ]) {
      patch(
        g,
        (x - half * 1.5) * flip,
        0.12,
        (x - half * 0.6) * flip,
        -high * 0.8,
        (x + half * 0.6) * flip,
        -high * 0.8,
        (x + half * 1.6) * flip,
        0.12,
      );
      round(g, x * flip, -high * 0.86, half * 1.15, 0.07);
    }
    return;
  }
  patch(g, -0.6, 0.12, -0.42, -0.34, -0.36, -0.72, 0.3, -0.75, 0.38, -0.34, 0.58, 0.12);
}
