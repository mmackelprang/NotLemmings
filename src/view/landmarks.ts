// Big things far off, one to a level, so that no two levels look alike. All drawn for this game.
// Each stands on (0, 0) and is about 1 high.
import type { Ctx } from './characters.ts';
import { noise } from './paint.ts';

/** Taken from the colours of the hills, so a landmark always belongs where it stands. */
export interface Tones {
  body: string;
  shade: string;
  /** Windows, lamps, water and sails. */
  glow: string;
}

export type Landmark = (g: Ctx, c: Tones, t: number) => void;

function shape(g: Ctx, fill: string, ...p: number[]): void {
  g.fillStyle = fill;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
}

function round(g: Ctx, fill: string, x: number, y: number, rx: number, ry = rx, turn = 0): void {
  g.fillStyle = fill;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

function stroke(g: Ctx, color: string, width: number, ...p: number[]): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
}

function bend(g: Ctx, color: string, width: number, [a, b, c, d, e, f]: readonly number[]): void {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(a, b);
  g.quadraticCurveTo(c, d, e, f);
  g.stroke();
}

/** Brightens and dims, slowly. */
const twinkle = (t: number, i: number): number => 0.65 + Math.sin(t * 0.04 + i * 2.1) * 0.35;

export const lighthouse: Landmark = (g, c, t) => {
  const turn = t * 0.012;
  const reach = Math.cos(turn) * 1.7;
  g.globalAlpha = 0.1 + Math.abs(Math.cos(turn)) * 0.16;
  for (const way of [1, -1]) shape(g, c.glow, 0, -0.93, way * reach, -0.93 - 0.17, way * reach, -0.93 + 0.13);
  g.globalAlpha = 1;
  round(g, c.shade, 0, 0.04, 0.42, 0.13);
  shape(g, c.body, -0.13, 0.02, -0.075, -0.84, 0.075, -0.84, 0.13, 0.02);
  for (const [y, w] of [
    [-0.2, 0.118],
    [-0.5, 0.098],
  ])
    shape(g, c.shade, -w, y, -w + 0.009, y - 0.14, w - 0.009, y - 0.14, w, y);
  shape(g, c.shade, 0.03, 0.02, 0.03, -0.84, 0.075, -0.84, 0.13, 0.02);
  g.fillStyle = c.shade;
  g.fillRect(-0.11, -0.86, 0.22, 0.03);
  g.fillStyle = c.glow;
  g.fillRect(-0.05, -0.97, 0.1, 0.11);
  shape(g, c.shade, -0.08, -0.97, 0, -1.07, 0.08, -0.97);
};

export const wreck: Landmark = (g, c, t) => {
  g.save();
  g.rotate(-0.16 + Math.sin(t * 0.008) * 0.008);
  for (let i = 0; i < 6; i++) {
    const x = -0.5 + i * 0.17;
    bend(g, c.shade, 0.035, [x, 0.1, x - 0.09, -0.18, x + 0.03, -0.42 + i * 0.03]);
  }
  shape(g, c.body, -0.72, -0.4, -0.55, 0.14, 0.52, 0.14, 0.74, -0.24, 0.5, -0.12, 0.02, -0.06, -0.4, -0.16);
  for (const y of [0, 0.07]) stroke(g, c.shade, 0.015, -0.57, y, 0.58, y - 0.02);
  stroke(g, c.shade, 0.045, 0.06, 0.05, 0.12, -0.96);
  stroke(g, c.shade, 0.028, -0.18, -0.68, 0.42, -0.74);
  shape(g, `${c.glow}90`, -0.15, -0.66, 0.38, -0.71, 0.3, -0.38, 0.2, -0.46, 0.08, -0.33, -0.02, -0.44);
  g.restore();
};

export const wheel: Landmark = (g, c, t) => {
  const [y, r] = [-0.56, 0.42];
  stroke(g, c.shade, 0.045, -0.26, 0.06, 0, y, 0.26, 0.06);
  g.strokeStyle = c.body;
  g.lineWidth = 0.03;
  for (const k of [1, 0.86]) {
    g.beginPath();
    g.arc(0, y, r * k, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.004;
    const [x, at] = [Math.cos(a) * r, y + Math.sin(a) * r];
    stroke(g, c.body, 0.012, 0, y, x, at);
    round(g, i % 2 ? c.glow : c.shade, x, at + 0.045, 0.045, 0.04);
  }
  round(g, c.shade, 0, y, 0.05);
};

export const arch: Landmark = (g, c, t) => {
  g.fillStyle = c.body;
  g.beginPath();
  g.moveTo(-0.78, 0.1);
  g.bezierCurveTo(-0.74, -0.7, -0.5, -0.98, -0.1, -0.94);
  g.bezierCurveTo(0.3, -1.04, 0.62, -0.8, 0.68, 0.1);
  g.lineTo(0.38, 0.1);
  g.bezierCurveTo(0.34, -0.36, 0.2, -0.58, -0.04, -0.57);
  g.bezierCurveTo(-0.28, -0.56, -0.36, -0.3, -0.36, 0.1);
  g.fill();
  bend(g, c.shade, 0.03, [-0.6, -0.4, -0.45, -0.75, -0.12, -0.8]);
  bend(g, c.shade, 0.024, [0.52, -0.15, 0.5, -0.5, 0.34, -0.66]);
  for (let i = 0; i < 7; i++)
    round(g, c.shade, -0.5 + i * 0.16, -0.86 - Math.sin(i * 0.52) * 0.09, 0.07, 0.035);
  g.globalAlpha = 0.5;
  for (const x of [-0.56, 0.52]) round(g, c.glow, x, 0.05, 0.24 + Math.sin(t * 0.03 + x) * 0.03, 0.02);
  g.globalAlpha = 1;
};

export const harbour: Landmark = (g, c, t) => {
  const houses = [
    [-0.8, 0.22, 0.42],
    [-0.56, 0.2, 0.58],
    [-0.35, 0.24, 0.48],
    [-0.1, 0.19, 0.7],
    [0.1, 0.25, 0.5],
    [0.36, 0.2, 0.62],
    [0.57, 0.24, 0.4],
  ];
  houses.forEach(([x, w, h], i) => {
    const wall = i % 2 ? c.shade : c.body;
    g.fillStyle = wall;
    g.fillRect(x, -h, w, h + 0.1);
    shape(g, i % 2 ? c.body : c.shade, x - 0.02, -h, x + w / 2, -h - 0.17, x + w + 0.02, -h);
    for (let k = 0; k < Math.floor(h / 0.17); k++)
      for (const side of [0.26, 0.66]) {
        if (noise(i * 7 + k * 3 + side) < 0.3) continue;
        g.globalAlpha = twinkle(t, i * 3 + k + side * 5);
        g.fillStyle = c.glow;
        g.fillRect(x + w * side - 0.02, -h + 0.05 + k * 0.16, 0.045, 0.07);
      }
    g.globalAlpha = 1;
  });
};

export const windmill: Landmark = (g, c, t) => {
  shape(g, c.body, -0.17, 0.08, -0.1, -0.62, 0.1, -0.62, 0.17, 0.08);
  shape(g, c.shade, 0.04, 0.08, 0.03, -0.62, 0.1, -0.62, 0.17, 0.08);
  shape(g, c.shade, -0.13, -0.6, 0, -0.78, 0.13, -0.6);
  g.fillStyle = c.glow;
  g.fillRect(-0.03, -0.42, 0.06, 0.08);
  g.save();
  g.translate(0, -0.64);
  g.rotate(t * 0.012 + 0.3);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    stroke(g, c.shade, 0.022, 0, 0, 0, -0.46);
    shape(g, `${c.glow}b0`, 0.012, -0.12, 0.1, -0.14, 0.1, -0.45, 0.012, -0.45);
  }
  g.restore();
};

export const waterfall: Landmark = (g, c, t) => {
  shape(
    g,
    c.body,
    -0.95,
    0.1,
    -0.86,
    -0.5,
    -0.6,
    -0.86,
    -0.2,
    -0.98,
    0.3,
    -0.92,
    0.62,
    -0.74,
    0.86,
    -0.3,
    0.98,
    0.1,
  );
  shape(g, c.shade, -0.3, 0.1, -0.2, -0.94, 0.24, -0.92, 0.36, 0.1);
  g.save();
  g.beginPath();
  g.moveTo(-0.16, -0.95);
  g.quadraticCurveTo(-0.13, -0.4, -0.22, 0.06);
  g.lineTo(0.27, 0.06);
  g.quadraticCurveTo(0.15, -0.4, 0.17, -0.93);
  g.clip();
  g.fillStyle = '#e2f6ffd8';
  g.fillRect(-0.3, -1, 0.7, 1.1);
  for (let i = 0; i < 16; i++) {
    const y = -1 + ((noise(i + 4) + t * 0.006) % 1) * 1.15;
    stroke(
      g,
      i % 3 ? '#ffffffb0' : `${c.shade}70`,
      0.016,
      -0.19 + noise(i) * 0.4,
      y,
      -0.2 + noise(i) * 0.42,
      y + 0.16,
    );
  }
  g.restore();
  g.globalAlpha = 0.5;
  for (let i = 0; i < 5; i++)
    round(g, '#ffffff', -0.26 + i * 0.14, 0.02 - Math.abs(Math.sin(t * 0.02 + i)) * 0.03, 0.12, 0.06);
  g.globalAlpha = 1;
  for (const [x, y] of [
    [-0.55, -0.82],
    [0.44, -0.84],
    [-0.32, -0.94],
    [0.68, -0.6],
  ])
    round(g, c.shade, x, y, 0.13, 0.07);
};

export const greatTree: Landmark = (g, c, t) => {
  for (const [x, foot] of [
    [-0.1, -0.24],
    [0, 0],
    [0.1, 0.22],
  ])
    shape(g, c.shade, foot - 0.07, 0.1, x - 0.05, -0.5, x + 0.06, -0.5, foot + 0.08, 0.1);
  for (let i = 0; i < 9; i++) {
    const x = -0.56 + i * 0.14;
    bend(g, c.shade, 0.012, [x, -0.6, x + Math.sin(t * 0.015 + i) * 0.03, -0.35, x, -0.3 + noise(i) * 0.25]);
  }
  for (const [x, y, r] of [
    [-0.5, -0.62, 0.26],
    [0.5, -0.64, 0.27],
    [-0.22, -0.78, 0.29],
    [0.24, -0.8, 0.3],
    [0, -0.68, 0.32],
  ]) {
    round(g, c.shade, x, y, r, r * 0.72);
    round(g, c.body, x - 0.02, y - 0.05, r * 0.86, r * 0.55);
  }
  for (let i = 0; i < 9; i++) {
    g.globalAlpha = twinkle(t, i);
    round(g, c.glow, -0.55 + noise(i + 3) * 1.1, -0.86 + noise(i + 8) * 0.36, 0.022);
  }
  g.globalAlpha = 1;
};

export const bridge: Landmark = (g, c, t) => {
  for (const way of [-1, 1]) {
    shape(
      g,
      c.body,
      way * 1.05,
      0.1,
      way * 1.0,
      -0.72,
      way * 0.86,
      -0.84,
      way * 0.62,
      -0.78,
      way * 0.56,
      0.1,
    );
    round(g, c.shade, way * 0.83, -0.8, 0.22, 0.07);
    shape(g, c.shade, way * 0.7, 0.1, way * 0.68, -0.5, way * 0.6, -0.5, way * 0.56, 0.1);
  }
  const sag = (x: number): number => -0.72 + (1 - (x / 0.64) ** 2) * (0.2 + Math.sin(t * 0.02) * 0.012);
  for (let i = 0; i <= 16; i++) {
    const x = -0.64 + i * 0.08;
    stroke(g, c.shade, 0.012, x, sag(x) - 0.11, x, sag(x));
    stroke(g, c.glow, 0.022, x - 0.022, sag(x), x + 0.022, sag(x));
  }
  g.strokeStyle = c.shade;
  g.lineWidth = 0.014;
  g.beginPath();
  for (let x = -0.64; x <= 0.65; x += 0.08) g.lineTo(x, sag(x) - 0.11);
  g.stroke();
};

export const smoking: Landmark = (g, c, t) => {
  for (let i = 0; i < 7; i++) {
    const k = (t * 0.0025 + i / 7) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.4;
    round(
      g,
      i % 2 ? c.glow : c.body,
      k * 0.42 + Math.sin(i * 2) * 0.03,
      -0.74 - k * 0.55,
      0.06 + k * 0.17,
      0.05 + k * 0.11,
    );
  }
  g.globalAlpha = 1;
  g.fillStyle = c.body;
  g.beginPath();
  g.moveTo(-1.05, 0.1);
  g.quadraticCurveTo(-0.32, -0.2, -0.17, -0.74);
  g.quadraticCurveTo(0, -0.66, 0.17, -0.74);
  g.quadraticCurveTo(0.36, -0.2, 1.05, 0.1);
  g.fill();
  g.globalAlpha = twinkle(t, 0);
  round(g, c.glow, 0, -0.715, 0.13, 0.025);
  g.globalAlpha = 1;
  bend(g, c.glow, 0.026, [0.03, -0.7, 0.12, -0.5, 0.08, -0.36]);
  bend(g, c.shade, 0.03, [-0.1, -0.55, -0.24, -0.25, -0.5, -0.06]);
  bend(g, c.shade, 0.03, [0.2, -0.42, 0.34, -0.15, 0.58, -0.02]);
};

export const mesa: Landmark = (g, c) => {
  for (const [x, w, h] of [
    [-0.3, 0.44, 0.92],
    [0.5, 0.26, 0.62],
  ]) {
    shape(g, c.shade, x - w * 1.45, 0.1, x - w * 0.95, -h * 0.4, x + w * 0.95, -h * 0.4, x + w * 1.4, 0.1);
    shape(g, c.body, x - w, -h * 0.36, x - w * 0.88, -h, x + w * 0.84, -h * 0.97, x + w, -h * 0.36);
    for (const k of [0.5, 0.66, 0.84])
      stroke(g, `${c.glow}80`, 0.02, x - w * 0.92, -h * k, x + w * 0.9, -h * k + 0.01);
    shape(
      g,
      c.shade,
      x + w * 0.3,
      -h * 0.36,
      x + w * 0.36,
      -h * 0.98,
      x + w * 0.84,
      -h * 0.97,
      x + w,
      -h * 0.36,
    );
  }
};

export const baobab: Landmark = (g, c, t) => {
  g.fillStyle = c.shade;
  g.beginPath();
  g.moveTo(-0.3, 0.1);
  g.bezierCurveTo(-0.16, -0.1, -0.25, -0.45, -0.13, -0.62);
  g.lineTo(0.15, -0.62);
  g.bezierCurveTo(0.27, -0.4, 0.14, -0.1, 0.32, 0.1);
  g.fill();
  for (const [x, y, w] of [
    [-0.62, -0.78, 0.055],
    [-0.38, -0.96, 0.05],
    [-0.06, -1.02, 0.05],
    [0.3, -0.97, 0.05],
    [0.6, -0.8, 0.055],
  ]) {
    bend(g, c.shade, w, [x * 0.18, -0.58, x * 0.5, -0.66, x, y]);
    round(g, c.shade, x, y, 0.17, 0.075);
    round(g, c.body, x - 0.01, y - 0.025, 0.14, 0.05);
  }
  bend(g, c.body, 0.03, [-0.08, 0, -0.03, -0.3, -0.07, -0.55]);
  for (const [x, y] of [
    [-0.45, -0.7],
    [0.42, -0.72],
    [0.1, -0.86],
  ]) {
    const swing = Math.sin(t * 0.025 + x * 5) * 0.012;
    stroke(g, c.shade, 0.008, x, y, x + swing, y + 0.12);
    round(g, c.glow, x + swing, y + 0.14, 0.022, 0.035);
  }
};

export const spires: Landmark = (g, c) => {
  for (const [x, h, w] of [
    [-0.55, 0.5, 0.15],
    [-0.2, 0.94, 0.2],
    [0.2, 0.68, 0.17],
    [0.52, 0.38, 0.14],
  ]) {
    g.fillStyle = c.body;
    g.beginPath();
    g.moveTo(x - w, 0.1);
    for (let k = 0; k <= 6; k++) g.lineTo(x - w * (1 - k / 7) + (k % 2) * 0.02, -h * (k / 6));
    for (let k = 6; k >= 0; k--) g.lineTo(x + w * (1 - k / 7.5) - (k % 2) * 0.025, -h * (k / 6) + 0.02);
    g.lineTo(x + w, 0.1);
    g.fill();
    bend(g, c.shade, 0.03, [x + w * 0.45, 0.02, x + w * 0.45, -h * 0.5, x + 0.02, -h * 0.88]);
    for (let k = 1; k < 4; k++) round(g, c.shade, x - w * 0.25, -h * k * 0.22, 0.02, 0.03);
  }
};

export const shell: Landmark = (g, c, t) => {
  g.fillStyle = c.body;
  g.beginPath();
  g.moveTo(-0.75, 0.1);
  g.bezierCurveTo(-0.8, -0.95, 0.5, -1.2, 0.62, -0.35);
  g.bezierCurveTo(0.66, -0.05, 0.72, 0.02, 0.92, 0.1);
  g.fill();
  g.strokeStyle = c.shade;
  g.lineWidth = 0.05;
  g.lineCap = 'round';
  g.beginPath();
  for (let a = 0; a < 14; a += 0.25)
    g.lineTo(-0.02 + Math.cos(a) * a * 0.037, -0.42 + Math.sin(a) * a * 0.032);
  g.stroke();
  for (let i = 0; i < 5; i++)
    round(g, `${c.glow}90`, -0.55 + i * 0.26, -0.62 - Math.sin(i * 0.8) * 0.2, 0.04, 0.03);
  g.globalAlpha = twinkle(t, 1) * 0.7;
  round(g, c.glow, 0.56, -0.04, 0.12, 0.09);
  g.globalAlpha = 1;
};

export const jetty: Landmark = (g, c, t) => {
  for (let i = 0; i < 9; i++) stroke(g, c.shade, 0.035, -1.1 + i * 0.27, -0.3, -1.1 + i * 0.27, 0.1);
  g.fillStyle = c.body;
  g.fillRect(-1.2, -0.36, 2.35, 0.08);
  shape(g, c.shade, 0.5, -0.36, 0.5, -0.66, 0.78, -0.9, 1.06, -0.66, 1.06, -0.36);
  g.fillStyle = c.glow;
  g.fillRect(0.68, -0.6, 0.2, 0.14);
  for (let i = 0; i < 5; i++) {
    const x = -1 + i * 0.33;
    stroke(g, c.shade, 0.02, x, -0.36, x, -0.58);
    g.globalAlpha = twinkle(t, i);
    round(g, c.glow, x, -0.61, 0.036);
    g.globalAlpha *= 0.25;
    round(g, c.glow, x, -0.61, 0.09);
    g.globalAlpha = 1;
  }
};

export const tallShip: Landmark = (g, c, t) => {
  g.save();
  g.rotate(Math.sin(t * 0.012) * 0.035);
  shape(g, c.shade, -0.62, -0.2, -0.48, 0.08, 0.46, 0.08, 0.7, -0.24, 0.4, -0.15, -0.4, -0.13);
  for (const [x, h, w] of [
    [-0.32, 0.8, 0.17],
    [0.02, 1, 0.21],
    [0.34, 0.78, 0.16],
  ]) {
    stroke(g, c.shade, 0.026, x, -0.1, x, -h);
    for (const k of [0.32, 0.62]) {
      const [top, low] = [-h + h * (k - 0.27), -h + h * k];
      g.fillStyle = k > 0.5 ? c.glow : c.body;
      g.beginPath();
      g.moveTo(x - w * 0.8, top);
      g.lineTo(x + w * 0.8, top);
      g.quadraticCurveTo(x + w * 1.25, (top + low) / 2, x + w, low);
      g.lineTo(x - w, low);
      g.quadraticCurveTo(x - w * 0.75, (top + low) / 2, x - w * 0.8, top);
      g.fill();
    }
    shape(g, c.glow, x, -h, x - 0.12, -h - 0.03, x, -h - 0.06);
  }
  g.restore();
};

export const seaGarden: Landmark = (g, c, t) => {
  for (let i = 0; i < 9; i++) {
    const x = -0.8 + i * 0.2;
    const h = 0.5 + noise(i + 2) * 0.5;
    const sway = Math.sin(t * 0.018 + i) * 0.05;
    bend(g, i % 2 ? c.body : c.shade, 0.07, [x, 0.1, x - 0.12, -h * 0.5, x + sway, -h]);
    for (let k = 1; k < 6; k++)
      round(
        g,
        i % 2 ? c.body : c.shade,
        x - 0.05 + (k % 2 ? 0.08 : -0.08) + (sway * k) / 6,
        (-h * k) / 6,
        0.08,
        0.03,
        k % 2 ? -0.5 : 0.5,
      );
    g.globalAlpha = twinkle(t, i);
    round(g, c.glow, x + sway, -h - 0.02, 0.028);
    g.globalAlpha = 1;
  }
};

export const pools: Landmark = (g, c, t) => {
  [0.98, 0.76, 0.56, 0.38].forEach((w, i) => {
    const y = -i * 0.2;
    g.fillStyle = i % 2 ? c.body : c.shade;
    g.beginPath();
    g.roundRect(-w + i * 0.04, y - 0.2, w * 1.9, 0.32, 0.07);
    g.fill();
    round(g, `${c.glow}d0`, i * 0.01, y - 0.2, w * 0.84, 0.045);
    for (let k = 0; k < 4 - i; k++) {
      const x = -w * 0.7 + k * 0.42;
      stroke(g, `${c.glow}a0`, 0.02, x, y - 0.17, x, y - 0.02 + Math.sin(t * 0.05 + k + i) * 0.015);
    }
  });
  for (let i = 0; i < 4; i++) {
    const k = (t * 0.004 + i / 4) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.35;
    round(g, '#ffffff', -0.2 + i * 0.13, -0.82 - k * 0.35, 0.08 + k * 0.08, 0.05 + k * 0.05);
  }
  g.globalAlpha = 1;
};

export const boulderNest: Landmark = (g, c) => {
  shape(g, c.shade, -0.5, 0.1, -0.3, -0.5, 0.26, -0.5, 0.44, 0.1);
  shape(g, c.body, -0.44, 0.1, -0.28, -0.5, 0.06, -0.5, -0.02, 0.1);
  round(g, c.shade, 0, -0.55, 0.52, 0.12);
  for (let i = 0; i < 11; i++)
    stroke(
      g,
      i % 2 ? c.body : c.glow,
      0.02,
      -0.5 + i * 0.09,
      -0.6 + (i % 3) * 0.05,
      -0.38 + i * 0.09,
      -0.5 - (i % 2) * 0.07,
    );
  for (const [x, r] of [
    [-0.2, 0.14],
    [0.04, 0.17],
    [0.26, 0.13],
  ]) {
    round(g, c.glow, x, -0.7, r, r * 1.35);
    round(g, `${c.shade}80`, x + 0.03, -0.66, r * 0.22);
    round(g, `${c.shade}80`, x - 0.05, -0.76, r * 0.16);
  }
  round(g, c.shade, 0, -0.53, 0.5, 0.075);
};

export const rainbow: Landmark = (g, _, t) => {
  g.globalAlpha = 0.42 + Math.sin(t * 0.01) * 0.08;
  ['#ff8a8a', '#ffb870', '#fff08a', '#96e8a0', '#8ac8ff', '#c0a0ff'].forEach((color, i) => {
    g.strokeStyle = color;
    g.lineWidth = 0.05;
    g.beginPath();
    g.arc(0, 0.12, 1.12 - i * 0.048, Math.PI, 0);
    g.stroke();
  });
  g.globalAlpha = 1;
};

export const longNecks: Landmark = (g, c, t) => {
  for (const [x, size, flip] of [
    [-0.55, 0.8, 1],
    [0.1, 1, 1],
    [0.62, 0.62, -1],
  ]) {
    const nod = Math.sin(t * 0.016 + x * 4) * 0.02;
    g.save();
    g.translate(x, 0.04);
    g.scale(size * flip, size);
    for (const leg of [-0.15, -0.08, 0.1, 0.17]) stroke(g, c.shade, 0.026, leg, 0, leg * 0.9, -0.36);
    round(g, c.body, 0.01, -0.42, 0.2, 0.1, -0.16);
    shape(g, c.body, 0.09, -0.4, 0.27 + nod, -0.92, 0.34 + nod, -0.9, 0.21, -0.38);
    round(g, c.body, 0.35 + nod, -0.94, 0.085, 0.04, 0.35);
    stroke(g, c.shade, 0.014, 0.29 + nod, -0.95, 0.28 + nod, -1.01);
    for (const [px, py] of [
      [-0.08, -0.45],
      [0.03, -0.4],
      [0.12, -0.46],
      [0.2, -0.6],
      [0.25, -0.75],
    ])
      round(g, c.shade, px, py, 0.026, 0.02);
    g.restore();
  }
};

export const windPump: Landmark = (g, c, t) => {
  stroke(g, c.shade, 0.026, -0.2, 0.08, -0.03, -0.72);
  stroke(g, c.shade, 0.026, 0.2, 0.08, 0.03, -0.72);
  for (const [y, w] of [
    [-0.08, 0.165],
    [-0.3, 0.115],
    [-0.5, 0.075],
  ])
    stroke(g, c.shade, 0.016, -w, y, w, y - 0.12);
  shape(g, c.body, 0.05, -0.75, 0.36, -0.88, 0.36, -0.64);
  g.save();
  g.translate(0, -0.76);
  g.rotate(t * 0.02);
  for (let i = 0; i < 12; i++) {
    g.rotate(Math.PI / 6);
    shape(g, i % 2 ? c.glow : c.body, -0.012, -0.05, 0.05, -0.23, -0.02, -0.24);
  }
  g.restore();
  round(g, c.shade, 0, -0.76, 0.035);
  round(g, c.shade, 0.48, 0.02, 0.2, 0.07);
  round(g, c.glow, 0.48, -0.01, 0.17, 0.035);
};

/** Little houses on legs over the water. */
export const stilts: Landmark = (g, c, t) => {
  for (const [x, s, up] of [
    [-0.72, 0.72, 0.26],
    [-0.08, 1, 0.34],
    [0.64, 0.8, 0.28],
  ]) {
    for (const leg of [-0.2, -0.07, 0.07, 0.2])
      stroke(g, c.shade, 0.024, x + leg * s, 0.1, x + leg * s * 0.9, -up);
    g.fillStyle = c.shade;
    g.fillRect(x - 0.29 * s, -up - 0.03, 0.58 * s, 0.045);
    g.fillStyle = c.body;
    g.fillRect(x - 0.2 * s, -up - 0.27 * s, 0.4 * s, 0.26 * s);
    g.globalAlpha = twinkle(t, x * 9);
    g.fillStyle = c.glow;
    g.fillRect(x - 0.05 * s, -up - 0.2 * s, 0.1 * s, 0.18 * s);
    g.globalAlpha = 1;
    shape(g, c.shade, x - 0.33 * s, -up - 0.23 * s, x, -up - 0.62 * s, x + 0.33 * s, -up - 0.23 * s);
  }
  stroke(g, c.shade, 0.018, -0.52, -0.27, -0.34, -0.32);
  stroke(g, c.shade, 0.018, 0.2, -0.33, 0.42, -0.29);
};

/** Round huts with grass roofs, and a thread of smoke. */
export const huts: Landmark = (g, c, t) => {
  for (let i = 0; i < 5; i++) {
    const k = (t * 0.004 + i / 5) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.35;
    round(g, c.glow, 0.12 + Math.sin(k * 5) * 0.05, -0.68 - k * 0.42, 0.03 + k * 0.05);
  }
  g.globalAlpha = 1;
  for (const [x, s] of [
    [-0.72, 0.66],
    [0.76, 0.72],
    [0.04, 1],
  ]) {
    g.fillStyle = c.body;
    g.fillRect(x - 0.24 * s, -0.32 * s, 0.48 * s, 0.32 * s + 0.1);
    g.globalAlpha = twinkle(t, x * 7);
    g.fillStyle = c.glow;
    g.beginPath();
    g.roundRect(x - 0.07 * s, -0.22 * s, 0.14 * s, 0.24 * s, 0.05 * s);
    g.fill();
    g.globalAlpha = 1;
    g.fillStyle = c.shade;
    g.beginPath();
    g.moveTo(x - 0.38 * s, -0.27 * s);
    g.quadraticCurveTo(x - 0.1 * s, -0.42 * s, x, -0.75 * s);
    g.quadraticCurveTo(x + 0.1 * s, -0.42 * s, x + 0.38 * s, -0.27 * s);
    g.fill();
    for (const lean of [-0.2, 0, 0.2])
      stroke(g, c.body, 0.01, x + lean * 0.3 * s, -0.6 * s, x + lean * s, -0.3 * s);
  }
};

/** A house up a tree, with lamps on a string. */
export const treehouse: Landmark = (g, c, t) => {
  shape(g, c.shade, -0.2, 0.1, -0.09, -0.3, -0.12, -0.8, 0.14, -0.8, 0.1, -0.3, 0.22, 0.1);
  for (const [x, y, r] of [
    [-0.42, -0.86, 0.26],
    [0.42, -0.84, 0.27],
    [0, -0.98, 0.32],
  ]) {
    round(g, c.shade, x, y, r, r * 0.68);
    round(g, c.body, x - 0.02, y - 0.045, r * 0.85, r * 0.5);
  }
  g.fillStyle = c.shade;
  g.fillRect(-0.42, -0.42, 0.84, 0.05);
  g.fillStyle = c.body;
  g.fillRect(-0.28, -0.7, 0.56, 0.28);
  shape(g, c.shade, -0.36, -0.68, 0, -0.92, 0.36, -0.68);
  for (const x of [-0.18, 0.08]) {
    g.globalAlpha = twinkle(t, x * 20);
    g.fillStyle = c.glow;
    g.fillRect(x, -0.62, 0.11, 0.12);
  }
  g.globalAlpha = 1;
  for (let k = 0; k < 6; k++) stroke(g, c.body, 0.014, 0.26, -0.36 + k * 0.075, 0.35, -0.36 + k * 0.075);
  stroke(g, c.body, 0.012, 0.26, -0.4, 0.26, 0.08);
  stroke(g, c.body, 0.012, 0.35, -0.4, 0.35, 0.08);
};

/** Still water among leaning palms. */
export const oasis: Landmark = (g, c, t) => {
  round(g, c.shade, 0, 0.02, 0.95, 0.12);
  round(g, c.glow, 0, 0, 0.74, 0.07);
  for (let i = 0; i < 3; i++) {
    g.globalAlpha = 0.55;
    const k = (t * 0.004 + i / 3) % 1;
    g.strokeStyle = '#ffffff';
    g.lineWidth = 0.008;
    g.beginPath();
    g.ellipse(-0.1, 0, 0.1 + k * 0.5, 0.01 + k * 0.045, 0, 0, Math.PI * 2);
    g.stroke();
  }
  g.globalAlpha = 1;
  for (const [x, high, lean] of [
    [-0.62, 0.72, 0.16],
    [-0.44, 0.96, -0.1],
    [0.5, 0.88, -0.17],
    [0.7, 0.6, 0.1],
  ]) {
    const [tx, sway] = [x + lean, Math.sin(t * 0.02 + x * 4) * 0.02];
    bend(g, c.shade, 0.045, [x, 0.04, x, -high * 0.5, tx, -high]);
    for (let k = 0; k < 7; k++) {
      const a = -Math.PI + (k / 6) * Math.PI;
      const [ex, ey] = [tx + Math.cos(a) * 0.27 + sway, -high + Math.sin(a) * 0.1 + 0.09];
      bend(g, k % 2 ? c.body : c.shade, 0.04, [
        tx,
        -high,
        tx + Math.cos(a) * 0.17,
        -high - 0.11 + Math.sin(a) * 0.06,
        ex,
        ey,
      ]);
    }
  }
};

/** One enormous stone that has never quite fallen off. */
export const balance: Landmark = (g, c) => {
  shape(
    g,
    c.shade,
    -0.7,
    0.1,
    -0.46,
    -0.14,
    -0.2,
    -0.22,
    -0.08,
    -0.44,
    0.09,
    -0.44,
    0.2,
    -0.2,
    0.5,
    -0.1,
    0.76,
    0.1,
  );
  round(g, c.shade, 0.02, -0.68, 0.46, 0.27, -0.09);
  round(g, c.body, -0.03, -0.71, 0.4, 0.215, -0.09);
  bend(g, c.shade, 0.018, [-0.3, -0.76, 0, -0.66, 0.3, -0.76]);
  round(g, `${c.glow}70`, -0.14, -0.83, 0.17, 0.035, -0.12);
  round(g, c.body, -0.36, -0.06, 0.16, 0.1);
  round(g, c.body, 0.42, -0.04, 0.13, 0.08);
};

/** Flowers as tall as trees, that nod. */
export const giantFlowers: Landmark = (g, c, t) => {
  for (const [x, high, r, many] of [
    [-0.5, 0.62, 0.17, 6],
    [0.48, 0.74, 0.19, 7],
    [0, 0.94, 0.24, 8],
  ]) {
    const nod = Math.sin(t * 0.016 + x * 5) * 0.03;
    bend(g, c.shade, 0.045, [x, 0.1, x + 0.06, -high * 0.5, x + nod, -high]);
    round(g, c.shade, x + 0.12, -high * 0.35, 0.13, 0.05, -0.5);
    round(g, c.shade, x - 0.1, -high * 0.22, 0.12, 0.045, 0.5);
    for (let k = 0; k < many; k++) {
      const a = (k / many) * Math.PI * 2 + nod;
      round(
        g,
        k % 2 ? c.glow : c.body,
        x + nod + Math.cos(a) * r * 0.62,
        -high + Math.sin(a) * r * 0.62,
        r * 0.5,
        r * 0.25,
        a,
      );
    }
    round(g, c.shade, x + nod, -high, r * 0.33);
    round(g, `${c.glow}90`, x + nod - r * 0.07, -high - r * 0.08, r * 0.15);
  }
};
