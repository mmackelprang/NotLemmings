// What the land is made of in the fourth and fifth worlds, drawn for this game. The first worlds' are in
// paint.ts and in each theme.
import { HEIGHT } from '../sim/index.ts';
import { blob, line, type Ctx } from './characters.ts';
import { noise } from './paint.ts';

function fill(g: Ctx, w: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(0, 0, w, HEIGHT);
}

/** Soft layers, one below another. */
function layers(g: Ctx, w: number, colors: readonly string[], deep: number, wave: number): void {
  for (let i = 0; i * deep < HEIGHT; i++) {
    g.fillStyle = colors[i % colors.length];
    g.beginPath();
    g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 10; x += 10)
      g.lineTo(x, i * deep + Math.sin(x * 0.014 + i * 1.7) * wave + Math.sin(x * 0.047 + i) * wave * 0.35);
    g.lineTo(w + 10, HEIGHT);
    g.fill();
  }
}

/** Driftwood Harbor: old ship's timbers laid side by side, with nails, knots and portholes. */
export function timber(g: Ctx, w: number): void {
  fill(g, w, '#b07a4e');
  const [wide, high] = [92, 16];
  for (let row = 0; row * high < HEIGHT; row++)
    for (let i = -1; i * wide < w + wide; i++) {
      const k = row * 29 + i * 13;
      const x = i * wide + ((row * 37) % wide);
      const y = row * high;
      g.fillStyle = ['#c08a5a', '#b27b4f', '#cc9a68', '#a56f49', '#b98a6a'][Math.floor(noise(k) * 5)];
      g.fillRect(x, y, wide, high);
      for (const dy of [4, 8, 12])
        line(
          g,
          '#7a4c3440',
          0.8,
          x + 5,
          y + dy,
          x + 30,
          y + dy + noise(k + dy) * 2 - 1,
          x + wide - 6,
          y + dy,
        );
      g.fillStyle = '#5f3a2c70';
      g.fillRect(x, y + high - 1.8, wide, 1.8);
      g.fillRect(x + wide - 1.6, y, 1.6, high);
      g.fillStyle = '#ffe6bc50';
      g.fillRect(x, y, wide - 1.6, 1.4);
      for (const dx of [5, wide - 7]) blob(g, x + dx, y + 8, 1.3, 1.3, '#5b4a50');
      const pick = Math.floor(noise(k + 5) * 7);
      if (pick === 0) {
        blob(g, x + 44, y + 8, 5, 2.8, '#8a5a3c');
        blob(g, x + 44, y + 8, 2.4, 1.2, '#6d432e');
      } else if (pick === 1) {
        blob(g, x + 60, y + 7.5, 6, 6, '#e0b45c');
        blob(g, x + 60, y + 7.5, 4.3, 4.3, '#3f7f92');
        blob(g, x + 58.6, y + 6, 1.7, 1.1, '#c8f0f4', -0.6);
      }
    }
}

/** Blowhole Point: blue-grey rock in broken slabs, wet, with limpets and weed in the cracks. */
export function slate(g: Ctx, w: number): void {
  fill(g, w, '#4d6684');
  const [wide, high] = [58, 21];
  for (let row = 0; row * high < HEIGHT + high; row++)
    for (let i = -1; i * wide < w + wide; i++) {
      const k = row * 19 + i * 7;
      const x = i * wide + ((row * 23) % wide) + noise(k) * 8;
      const y = row * high + Math.sin(x * 0.02) * 3;
      const [r, l] = [wide - 1.4 - noise(k + 2) * 7, high - 1.3];
      g.fillStyle = ['#7f9ab6', '#718ca9', '#8ea7bf', '#657f9d', '#7c90b4'][Math.floor(noise(k + 9) * 5)];
      g.beginPath();
      g.moveTo(x + 4, y);
      g.lineTo(x + r, y + noise(k + 3) * 4);
      g.lineTo(x + r - 5, y + l);
      g.lineTo(x, y + l - noise(k + 4) * 4);
      g.fill();
      line(g, '#d8ecf870', 1.2, x + 6, y + 1.6, x + r * 0.7, y + 2.4 + noise(k + 3) * 2);
      const pick = Math.floor(noise(k + 13) * 6);
      if (pick === 0)
        for (const [dx, dy, s] of [
          [16, 12, 3.2],
          [23, 10, 2.4],
          [21, 15.5, 2],
        ]) {
          blob(g, x + dx, y + dy, s, s * 0.85, '#f0e2cc');
          blob(g, x + dx, y + dy, s * 0.4, s * 0.35, '#8a7a7c');
        }
      else if (pick === 1) line(g, '#4fae94', 2, x + 30, y + 18, x + 34, y + 12, x + 32, y + 7);
      else if (pick === 2) line(g, '#eaf6ff80', 1.3, x + 12, y + 16, x + 27, y + 9, x + 40, y + 12);
    }
}

/** Lagoon Falls: cool violet stone, worn smooth by water, with spirals from long ago and bright drops. */
export function wetStone(g: Ctx, w: number): void {
  fill(g, w, '#827db4');
  layers(g, w, ['#9691c6', '#837eb6', '#a5a0d0', '#7874aa', '#8e88be'], 23, 6);
  for (let i = 0; i < w * 0.13; i++) {
    const [x, y] = [noise(i) * w, noise(i + 900) * HEIGHT];
    blob(g, x, y, 13 + noise(i + 3) * 14, 2 + noise(i + 4) * 2.4, i % 2 ? '#d4e8f44a' : '#57548c40', 0.06);
  }
  for (let i = 0; i < w / 17; i++) {
    const [x, y] = [noise(i + 40) * w, 18 + noise(i + 640) * (HEIGHT - 26)];
    if (i % 3 === 0) {
      g.strokeStyle = '#dcf8dc';
      g.lineWidth = 1.5;
      g.beginPath();
      for (let a = 1; a < 12; a += 0.4) g.lineTo(x + Math.cos(a) * a * 0.62, y + Math.sin(a) * a * 0.62);
      g.stroke();
    } else if (i % 3 === 1) {
      blob(g, x, y, 5.4, 3.7, '#4f9c92', noise(i) * 3);
      blob(g, x - 1.2, y - 1.1, 2.4, 1.1, '#a8e0cc', noise(i) * 3);
    } else
      for (const [dx, dy] of [
        [0, 0],
        [7, 4],
        [2, 9],
      ]) {
        blob(g, x + dx, y + dy, 1.7, 2.3, '#d4fbff');
        blob(g, x + dx - 0.4, y + dy - 0.6, 0.6, 0.8, '#ffffff');
      }
  }
}

/** Steam Valley: bands of bright crust, each left by a hot spring, with bubbles in them. */
export function minerals(g: Ctx, w: number): void {
  fill(g, w, '#e89a58');
  layers(g, w, ['#f4cf8a', '#ee9f5c', '#fbe6b8', '#d9764e', '#f0b468', '#c9655a'], 17, 5);
  for (let i = 0; i < w / 9; i++) {
    const [x, y] = [noise(i + 40) * w, 12 + noise(i + 640) * (HEIGHT - 18)];
    if (i % 4 === 0) {
      blob(g, x, y, 8, 4.4, '#fff2cc');
      blob(g, x, y, 6, 3, '#4fc4bc');
      blob(g, x - 1.4, y - 0.8, 2.4, 0.9, '#c8fff4');
    } else if (i % 4 === 1) {
      g.fillStyle = '#ffe070';
      for (const [dx, up] of [
        [-3, 5],
        [0, 8],
        [3, 6],
      ]) {
        g.beginPath();
        g.moveTo(x + dx - 1.8, y);
        g.lineTo(x + dx, y - up);
        g.lineTo(x + dx + 1.8, y);
        g.fill();
      }
    } else
      for (const k of [0, 1, 2])
        blob(g, x + k * 5, y + noise(i + k) * 6, 1.5, 1.2, i % 2 ? '#a84c4a80' : '#fff6da90');
  }
}

/** Baobab Flats: clay that dried and cracked into plates, with seeds asleep in it. */
export function clay(g: Ctx, w: number): void {
  fill(g, w, '#8a5236');
  const size = 27;
  for (let row = 0; row * size < HEIGHT + size; row++)
    for (let i = -1; i * size < w + size; i++) {
      const at = (r: number, c: number): [number, number] => {
        const k = r * 41 + c * 17;
        return [c * size + (r % 2) * 11 + noise(k + 100) * 12, r * size + noise(k + 200) * 12 - 6];
      };
      const corners = [at(row, i), at(row, i + 1), at(row + 1, i + 1), at(row + 1, i)];
      const [mx, my] = [0, 1].map((n) => corners.reduce((sum, p) => sum + p[n], 0) / 4);
      const k = row * 31 + i * 7;
      g.fillStyle = ['#d99a64', '#cf8c58', '#e2a974', '#c68050'][Math.floor(noise(k + 3) * 4)];
      g.beginPath();
      for (const [x, y] of corners) g.lineTo(mx + (x - mx) * 0.93, my + (y - my) * 0.93);
      g.closePath();
      g.fill();
      blob(g, mx - 3, my - 5, 6, 1.8, '#ffe4b850', -0.1);
      const pick = Math.floor(noise(k + 23) * 8);
      if (pick === 0) {
        blob(g, mx, my, 5.6, 3.6, '#7f8f4c', 0.5);
        blob(g, mx - 1.2, my - 1, 2.8, 1.1, '#bccb7c', 0.5);
      } else if (pick === 1) {
        blob(g, mx, my, 4.2, 4.2, '#fff0d4');
        blob(g, mx, my, 2.4, 2.4, '#e8b48c');
      }
    }
}

/** Whistling Canyon: stripes of red and cream, carved by the wind. */
export function strata(g: Ctx, w: number): void {
  fill(g, w, '#c8604a');
  const stripes = ['#d9735a', '#f0b890', '#c25a48', '#e58f6c', '#f7d4ac', '#b04c44', '#dd8060'];
  let y = 0;
  for (let i = 0; y < HEIGHT; i++) {
    g.fillStyle = stripes[i % stripes.length];
    g.beginPath();
    g.moveTo(0, HEIGHT);
    for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, y + Math.sin(x * 0.011 + i * 0.35) * 5 + x * 0.012 - 6);
    g.lineTo(w + 12, HEIGHT);
    g.fill();
    y += 5 + noise(i + 3) * 13;
  }
  for (let i = 0; i < w / 14; i++) {
    const [x, at] = [noise(i + 40) * w, 14 + noise(i + 640) * (HEIGHT - 20)];
    if (i % 3 === 0) {
      blob(g, x, at, 7.5, 3.3, '#8a3a3c');
      blob(g, x + 0.6, at + 0.9, 6, 2.1, '#6d2c34');
    } else if (i % 3 === 1) line(g, '#ffe8c890', 1.3, x, at, x + 9, at - 1.6, x + 19, at);
    else {
      blob(g, x, at, 3.6, 2.9, '#f9e2c4', 0.4);
      blob(g, x + 5, at + 2, 2.4, 1.9, '#a8646c', 0.2);
    }
  }
}
