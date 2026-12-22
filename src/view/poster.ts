import { FINS, grunion, gull, pool, type Ctx } from './characters.ts';
import { sand } from './paint.ts';
import { moon, sea } from './scenery.ts';

/** Walks across this much of the width, over and over. */
const FROM = 0.04;
const SPAN = 0.7;

/** The moving picture on the start screen. `w` and `h` are in page pixels, `t` in ticks. */
export function poster(g: Ctx, w: number, h: number, t: number): void {
  const ground = (x: number): number => h * 0.88 - Math.sin((x / w) * Math.PI) * h * 0.11;
  const put = (x: number, y: number, size: number, draw: () => void): void => {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    draw();
    g.restore();
  };

  const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, '#0b2545');
  sky.addColorStop(1, '#2a7f95');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  sea(g, w, h * 0.52, h, w * 0.72, t);
  moon(g, w * 0.72, h * 0.34, Math.min(w, h) * 0.09);

  const k = Math.min(h / 85, w / 125);
  put(w * 0.88, ground(w * 0.88) + 2, k * 0.85, () => {
    pool(g, t);
  });

  g.save();
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, ground(x));
  g.lineTo(w, h);
  g.clip();
  g.translate(0, h * 0.7);
  g.scale(2, 2);
  sand(g, w / 2 + 20);
  g.restore();
  g.strokeStyle = '#ffeec4';
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  for (let x = -8; x <= w + 8; x += 8) g.lineTo(x, ground(x));
  g.stroke();

  put(w * 0.13, h * 0.5, k * 0.6, () => {
    gull(g, t);
  });
  for (let i = 0; i < 5; i++) {
    const size = k * (0.95 + (i % 2) * 0.12);
    // A step for each unit walked, so their feet do not slide.
    const steps = t * 0.6 + i * 11;
    const x = w * (FROM + (((i * SPAN) / 5 + (steps * size) / w) % SPAN));
    put(x, ground(x) - 1, size, () => {
      grunion(g, { state: 'walk', t: steps, fin: FINS[i], eager: i === 2 });
    });
  }
  put(w * 0.47, h * 0.6 + Math.sin(t * 0.03) * h * 0.03, k * 0.6, () => {
    grunion(g, { state: 'fall', t, fin: FINS[5], floating: true });
  });
}
