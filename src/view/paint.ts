// What the land is made of in each world, drawn for this game.
import { HEIGHT } from '../sim/index.ts';
import type { Ctx } from './characters.ts';

/** A fixed scatter of numbers from 0 to 1, so nothing jumps about between frames. */
export function noise(i: number): number {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5;
  return v - Math.floor(v);
}

/** Moonlight Beach: layers of sand, with treasure in it. */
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

/** Coral Caves: rose coral, all lumps, branches and rings. */
export function coral(g: Ctx, w: number): void {
  g.fillStyle = '#d95d6a';
  g.fillRect(0, 0, w, HEIGHT);
  for (let i = 0; i < w * 0.3; i++) {
    const r = 9 + noise(i + 77) * 16;
    g.fillStyle = ['#e8707499', '#c94c6699', '#f0888099', '#b8456a99'][i % 4];
    g.beginPath();
    g.ellipse(noise(i) * w, noise(i + 900) * HEIGHT, r * 1.3, r, noise(i + 5) * 3, 0, Math.PI * 2);
    g.fill();
  }
  g.lineCap = 'round';
  for (let i = 0; i < w / 15; i++) {
    const x = noise(i + 40) * w;
    const y = 26 + noise(i + 640) * (HEIGHT - 26);
    if (i % 3 === 0) {
      g.strokeStyle = '#ffb59a';
      g.lineWidth = 2.6;
      g.beginPath();
      for (const a of [-0.7, -0.1, 0.55]) {
        g.moveTo(x, y);
        g.quadraticCurveTo(x + a * 6, y - 8, x + a * 17, y - 15);
      }
      g.stroke();
    } else if (i % 3 === 1) {
      g.fillStyle = '#7a2d5a';
      for (let j = 0; j < 5; j++) {
        g.beginPath();
        g.arc(x + noise(i * 5 + j) * 20, y - noise(i * 7 + j) * 14, 1.4 + noise(j + i) * 2, 0, Math.PI * 2);
        g.fill();
      }
    } else {
      g.strokeStyle = '#ffd6a0b0';
      g.lineWidth = 1.4;
      for (const r of [3, 6, 9]) {
        g.beginPath();
        g.arc(x, y, r, 0.4, 5);
        g.stroke();
      }
    }
  }
}

/** Sandcastle Bay: bricks pressed from wet sand, some with a window, a shell or beads. */
export function bricks(g: Ctx, w: number): void {
  const [wide, high] = [40, 20];
  for (let row = 0; row * high < HEIGHT; row++) {
    const y = row * high;
    for (let i = 0; i * wide - (row % 2) * 20 < w; i++) {
      const x = i * wide - (row % 2) * 20;
      const pick = Math.floor(noise(row * 17 + i * 5) * 60);
      g.fillStyle = ['#efc27a', '#e6b468', '#f5cf8e', '#dca75c'][pick % 4];
      g.fillRect(x, y, wide, high);
      g.fillStyle = '#8a532c40';
      g.fillRect(x, y + high - 2, wide, 2);
      g.fillRect(x + wide - 2, y, 2, high);
      g.fillStyle = '#fff6da70';
      g.fillRect(x, y, wide - 2, 1.6);
      if (pick % 7 === 0) {
        g.fillStyle = '#7b4a68';
        g.beginPath();
        g.moveTo(x + 14, y + 16);
        g.lineTo(x + 14, y + 9);
        g.arc(x + 19, y + 9, 5, Math.PI, 0);
        g.lineTo(x + 24, y + 16);
        g.fill();
      } else if (pick % 7 === 3) {
        g.fillStyle = '#ff7f7a';
        g.beginPath();
        g.arc(x + 19, y + 13, 6, Math.PI, 0);
        g.fill();
        g.strokeStyle = '#ffd8cc';
        g.lineWidth = 1;
        g.beginPath();
        for (const lean of [-3, 0, 3]) {
          g.moveTo(x + 19, y + 13);
          g.lineTo(x + 19 + lean, y + 8);
        }
        g.stroke();
      } else if (pick % 7 === 5) {
        g.fillStyle = '#3fb8af';
        for (const along of [9, 19, 29]) {
          g.beginPath();
          g.arc(x + along, y + 9.5, 2.4, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
  }
}
