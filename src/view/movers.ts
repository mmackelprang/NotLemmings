// Things that go by in the background. All drawn for this game, for show only.
// `w` and `h` are the size of the page, and `t` runs on in ticks. Standing still at t = 0 must look right too.
import { blob, line, type Ctx } from './characters.ts';
import type { Tones } from './landmarks.ts';
import { noise } from './paint.ts';

export type Mover = (g: Ctx, w: number, h: number, t: number, c: Tones) => void;

/**
 * Where something is on its way across, from `room` before one side to `room` past the other. `behind` is
 * how far it follows its leader, so each of a group comes round again only once it is out of sight itself.
 */
function across(w: number, t: number, speed: number, start: number, room = 80, behind = 0): number {
  const way = w + 2 * room;
  return ((((start * way + t * speed - behind) % way) + way) % way) - room;
}

const size = (h: number): number => Math.max(0.7, h / 620);

function place(g: Ctx, x: number, y: number, s: number, draw: () => void): void {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  draw();
  g.restore();
}

export const birds: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 9; i++) {
    const x = across(w, t, 0.5, 0.35, 80, Math.abs(i - 4) * 17 * size(h)) + noise(i) * 8;
    const y = h * 0.27 + (i - 4) * 9 * size(h) + Math.sin(t * 0.03 + i) * 3;
    const flap = Math.sin(t * 0.16 + i * 1.3) * 4 + 1;
    place(g, x, y, size(h), () => {
      line(g, c.shade, 1.8, -7, -flap, -2.5, -flap * 0.2 - 1, 0, 0, 2.5, -flap * 0.2 - 1, 7, -flap);
    });
  }
};

export const boats: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 3; i++) {
    const way = i % 2 ? -1 : 1;
    const x = across(w, t, 0.1 * way * (1 + i * 0.3), 0.2 + i * 0.31);
    place(g, x, h * (0.525 + i * 0.022) + Math.sin(t * 0.04 + i) * 1.4, size(h) * (0.8 + i * 0.3), () => {
      g.rotate(Math.sin(t * 0.03 + i) * 0.05);
      g.scale(way, 1);
      g.fillStyle = c.shade;
      g.beginPath();
      g.moveTo(-13, -3);
      g.lineTo(-9, 3);
      g.lineTo(9, 3);
      g.lineTo(14, -3);
      g.fill();
      g.fillStyle = ['#fff4dc', c.glow, '#ffd0b0'][i];
      g.beginPath();
      g.moveTo(1, -30);
      g.quadraticCurveTo(14, -16, 12, -5);
      g.lineTo(1, -5);
      g.moveTo(-1, -25);
      g.lineTo(-10, -5);
      g.lineTo(-1, -5);
      g.fill();
    });
  }
};

/** Comes up, blows, and goes down tail last. Then a rest, somewhere else. */
export const whale: Mover = (g, w, h, t, c) => {
  const round = 620;
  const [trip, k] = [Math.floor((t + 150) / round), ((t + 150) % round) / round];
  if (k > 0.75) return;
  const up = Math.sin((k / 0.75) * Math.PI);
  const x = w * (0.3 + noise(trip + 17) * 0.5) + k * 60;
  const y = h * 0.56;
  g.save();
  g.beginPath();
  g.rect(0, 0, w, y);
  g.clip();
  place(g, x, y + 26 * size(h) * (1 - up), size(h) * 1.5, () => {
    blob(g, 0, 2, 38, 15, c.shade);
    blob(g, 10, 5, 26, 9, `${c.body}90`);
    blob(g, 25, -3, 1.6, 1.8, '#ffffff');
    // The tail lifts as it dives.
    const lift = Math.max(0, k - 0.35) * 42;
    line(g, c.shade, 7, -32, 2, -45, -3 - lift);
    blob(g, -50, -7 - lift, 9, 3.6, c.shade, 0.5);
    blob(g, -43, -9 - lift, 8, 3.4, c.shade, -0.9);
    if (k > 0.12 && k < 0.5)
      for (let i = 0; i < 9; i++) {
        const p = ((t * 0.03 + i / 9) % 1) * 1.1;
        g.globalAlpha = 0.75 * (1 - p * 0.8);
        blob(g, 14 + (i - 4) * p * 3.6, -13 - Math.sin(p * 2.2) * 24, 1.8, 2.3, '#e8fbff');
      }
    g.globalAlpha = 1;
  });
  g.restore();
};

export const fireflies: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 30; i++) {
    const x = noise(i) * w + Math.sin(t * 0.011 + i * 2) * 26;
    const y = h * (0.3 + noise(i + 60) * 0.42) + Math.sin(t * 0.017 + i) * 14;
    const bright = 0.5 + Math.sin(t * 0.05 + i * 1.7) * 0.5;
    g.globalAlpha = bright * 0.22;
    blob(g, x, y, 7, 7, c.glow);
    g.globalAlpha = bright;
    blob(g, x, y, 1.9, 1.9, '#fffbd8');
  }
  g.globalAlpha = 1;
};

/** Leaves, petals or seeds on the wind. */
export const petals: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 24; i++) {
    const x = across(w, t, -0.35 - noise(i) * 0.4, noise(i + 5), 20);
    const y = h * (0.12 + ((noise(i + 30) + t * 0.0006 * (1 + noise(i))) % 1) * 0.6);
    blob(g, x, y + Math.sin(t * 0.04 + i) * 9, 4.4, 1.9, i % 3 ? c.glow : c.body, t * 0.03 + i);
  }
};

export const balloons: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 3; i++) {
    const x = across(w, t, 0.07 + i * 0.025, 0.3 + i * 0.27, 60);
    const y = h * (0.24 + i * 0.075) + Math.sin(t * 0.012 + i * 2) * 8;
    place(g, x, y, size(h) * (1.15 - i * 0.22), () => {
      const [a, b] = [
        [c.glow, c.shade],
        ['#ff9a8a', '#fff0d0'],
        ['#8ad0e8', '#fff0d0'],
      ][i];
      line(g, c.shade, 0.8, -7, 13, -3.5, 27);
      line(g, c.shade, 0.8, 7, 13, 3.5, 27);
      blob(g, 0, -3, 19, 20, a);
      blob(g, 0, -3, 11, 20, b);
      blob(g, 0, -3, 4.5, 20, a);
      g.fillStyle = c.shade;
      g.fillRect(-4.5, 26, 9, 6.5);
    });
  }
};

export const kites: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 4; i++) {
    const x = w * (0.2 + i * 0.21) + Math.sin(t * 0.016 + i * 1.7) * 26;
    const y = h * (0.24 + (i % 2) * 0.09) + Math.cos(t * 0.021 + i) * 15;
    place(g, x, y, size(h) * 1.1, () => {
      g.strokeStyle = '#ffffff50';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(0, 12);
      g.quadraticCurveTo(-24, 60, -52, h * 0.36);
      g.stroke();
      g.rotate(0.3 + Math.sin(t * 0.03 + i) * 0.16);
      const color = [c.glow, '#ff8f7a', '#8fd8c8', '#ffd76a'][i];
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, -15);
      g.lineTo(10, -2);
      g.lineTo(0, 14);
      g.lineTo(-10, -2);
      g.fill();
      line(g, '#ffffffa0', 0.8, 0, -15, 0, 14);
      line(g, '#ffffffa0', 0.8, -10, -2, 10, -2);
      for (let k = 1; k < 5; k++) blob(g, Math.sin(t * 0.08 + k) * 3, 14 + k * 6, 2.8, 1.3, color, k);
    });
  }
};

export const jellies: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 6; i++) {
    const beat = Math.sin(t * 0.05 + i * 1.4);
    const x = w * (0.08 + i * 0.17) + Math.sin(t * 0.008 + i) * 20;
    const y = h * (0.22 + noise(i + 9) * 0.3) + Math.sin(t * 0.012 + i * 2) * 16;
    place(g, x, y, size(h) * (0.8 + noise(i) * 0.6), () => {
      g.globalAlpha = 0.5;
      for (let k = -2; k <= 2; k++) {
        const sway = Math.sin(t * 0.05 + k + i) * 4;
        line(g, c.glow, 1.3, k * 4, 2, k * 4 + sway * 0.5, 13, k * 3.6 + sway, 25);
      }
      g.fillStyle = i % 2 ? c.glow : '#ffc0e8';
      g.beginPath();
      g.moveTo(-13 - beat, 3);
      g.bezierCurveTo(-14 - beat, -17 + beat, 14 + beat, -17 + beat, 13 + beat, 3);
      g.quadraticCurveTo(0, 7 + beat, -13 - beat, 3);
      g.fill();
      blob(g, -4, -6, 4, 2.2, '#ffffff', -0.4);
      g.globalAlpha = 1;
    });
  }
};

export const shootingStars: Mover = (g, w, h, t) => {
  for (let i = 0; i < 3; i++) {
    const round = 260 + i * 90;
    const [trip, k] = [Math.floor((t + i * 95) / round), ((t + i * 95) % round) / 34];
    if (k > 1) continue;
    const x = w * (0.15 + noise(trip * 3 + i) * 0.6) + k * 190;
    const y = h * (0.06 + noise(trip * 5 + i) * 0.17) + k * 62;
    const tail = g.createLinearGradient(x - 90, y - 29, x, y);
    tail.addColorStop(0, '#ffffff00');
    tail.addColorStop(1, '#ffffffe0');
    g.globalAlpha = Math.sin(k * Math.PI);
    line(g, '#ffffff', 0.1, x, y, x, y);
    g.strokeStyle = tail;
    g.lineWidth = 2.4;
    g.beginPath();
    g.moveTo(x - 90, y - 29);
    g.lineTo(x, y);
    g.stroke();
    g.globalAlpha = 1;
  }
};

export const embers: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 34; i++) {
    const k = (noise(i + 4) + t * 0.0016 * (0.6 + noise(i))) % 1;
    g.globalAlpha = Math.sin(k * Math.PI) * 0.85;
    const x = noise(i) * w + Math.sin(k * 9 + i) * 22;
    blob(g, x, h * (0.72 - k * 0.6), 1.7 + noise(i + 2), 1.7 + noise(i + 2), i % 3 ? '#ffb45a' : c.glow);
  }
  g.globalAlpha = 1;
};

export const butterflies: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 9; i++) {
    const x =
      across(w, t, (i % 2 ? 0.22 : -0.2) * (1 + noise(i)), noise(i + 40), 20) + Math.sin(t * 0.05 + i) * 9;
    const y = h * (0.26 + noise(i + 70) * 0.3) + Math.sin(t * 0.037 + i * 2) * 22;
    const open = 0.35 + Math.abs(Math.sin(t * 0.22 + i)) * 0.65;
    const color = [c.glow, '#ffb0d0', '#a8e0ff', '#ffe08a'][i % 4];
    place(g, x, y, size(h) * 1.1, () => {
      for (const way of [-1, 1]) {
        blob(g, way * 4 * open, -2.4, 4.6 * open, 4, color, way * 0.5);
        blob(g, way * 3 * open, 2.6, 3.3 * open, 2.8, color, -way * 0.5);
      }
      line(g, c.shade, 1.3, 0, -3.4, 0, 3.4);
    });
  }
};

/** A few in a row, out of the water and in again. */
export const leapers: Mover = (g, w, h, t, c) => {
  const y = h * 0.565;
  g.save();
  g.beginPath();
  g.rect(0, 0, w, y);
  g.clip();
  for (let i = 0; i < 4; i++) {
    const along = across(w, t + 40, 0.75, 0.3, 80, i * 48 * size(h));
    const a = ((t + 40) * 0.035 - i * 0.75) % (Math.PI * 2);
    place(g, along, y + 9 - Math.sin(a) * 34 * size(h), size(h) * 1.15, () => {
      g.rotate(-Math.cos(a) * 0.7);
      g.fillStyle = c.shade;
      g.beginPath();
      g.moveTo(19, 1);
      g.quadraticCurveTo(4, -12, -15, 0);
      g.lineTo(-22, -5);
      g.lineTo(-20, 5);
      g.lineTo(-13, 3);
      g.quadraticCurveTo(4, 7, 19, 1);
      g.moveTo(1, -6);
      g.lineTo(-6, -13);
      g.lineTo(-7, -4);
      g.fill();
      blob(g, 3, 1.8, 11, 2, `${c.glow}90`);
    });
  }
  g.restore();
};

/** Big animals walking home in a line, far away, the smallest last. */
export const herd: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 5; i++) {
    const s = size(h) * (i === 4 ? 0.62 : 1.15 - i * 0.08);
    const x = across(w, t, 0.13, 0.55, 80, i * 56 * size(h));
    place(g, x, h * 0.6, s, () => {
      const step = Math.sin(t * 0.06 + i * 1.4) * 3.4;
      for (const [leg, way] of [
        [-12, 1],
        [-6, -1],
        [8, -1],
        [14, 1],
      ])
        line(g, c.shade, 6, leg, -14, leg + step * way, 0);
      blob(g, 0, -24, 22, 14, c.shade);
      blob(g, 22, -29, 11, 11, c.shade);
      blob(g, 16, -28, 7, 10, c.body, 0.2);
      const trunk = Math.sin(t * 0.03 + i) * 3;
      line(g, c.shade, 4.6, 31, -27, 36, -16, 34 + trunk, -5);
      line(g, '#fff4dc', 2, 30, -20, 37, -19);
      line(g, c.shade, 1.8, -21, -27, -26, -14 + step * 0.4);
    });
  }
};

export const dustDevils: Mover = (g, w, h, t, c) => {
  for (let i = 0; i < 3; i++) {
    const x = across(w, t, i % 2 ? -0.28 : 0.34, 0.25 + i * 0.3, 60);
    place(g, x, h * 0.62, size(h) * (1.2 - i * 0.2), () => {
      for (let k = 0; k < 13; k++) {
        const half = 3 + k * 1.7;
        g.globalAlpha = 0.5 - k * 0.026;
        blob(g, Math.sin(t * 0.09 + k * 0.6) * (2 + k * 0.5), -k * 6.4, half, 2.7, k % 2 ? c.glow : c.body);
      }
      g.globalAlpha = 1;
    });
  }
};
