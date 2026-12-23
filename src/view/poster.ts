import type { Theme } from '../themes/theme.ts';
import { figure, type Ctx } from './characters.ts';
import { shine } from './scenery.ts';

/** Walks across this much of the width, over and over. */
const FROM = 0.04;
const SPAN = 0.7;

/** The moving picture on the start screen. `w` and `h` are in page pixels, `t` in ticks. */
export function poster(g: Ctx, theme: Theme, w: number, h: number, t: number): void {
  const { animal } = theme;
  const [look] = theme.looks;
  const ground = (x: number): number => h * 0.88 - Math.sin((x / w) * Math.PI) * h * 0.11;
  const put = (x: number, y: number, size: number, draw: () => void): void => {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    draw();
    g.restore();
  };

  const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
  sky.addColorStop(0, look.sky[0]);
  sky.addColorStop(1, look.sky[1]);
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  look.far(g, w, h * 0.52, h, w * 0.8, t);
  shine(g, look.light, w * 0.8, h * 0.34, Math.min(w, h) * 0.09);

  const k = Math.min(h / 85, w / 125);
  put(w * 0.88, ground(w * 0.88) + 2, k * 0.85, () => {
    theme.home(g, t);
  });

  g.save();
  g.beginPath();
  g.moveTo(0, h);
  for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, ground(x));
  g.lineTo(w, h);
  g.clip();
  g.translate(0, h * 0.7);
  g.scale(2, 2);
  look.paint(g, w / 2 + 20);
  g.restore();
  g.strokeStyle = look.rim;
  g.lineWidth = 5;
  g.lineCap = 'round';
  g.beginPath();
  for (let x = -8; x <= w + 8; x += 8) g.lineTo(x, ground(x));
  g.stroke();

  put(w * 0.13, h * 0.5, k * 0.6, () => {
    theme.carrier(g, t);
  });
  for (let i = 0; i < 5; i++) {
    const size = k * (0.95 + (i % 2) * 0.12);
    // A step for each unit walked, so their feet do not slide.
    const steps = t * 0.6 + i * 11;
    const x = w * (FROM + (((i * SPAN) / 5 + (steps * size) / w) % SPAN));
    put(x, ground(x) - 1, size, () => {
      figure(g, animal, { state: 'walk', t: steps, fin: animal.colors[i], eager: i === 2 });
    });
  }
  put(w * 0.34, h * 0.6 + Math.sin(t * 0.03) * h * 0.03, k * 0.6, () => {
    figure(g, animal, { state: 'fall', t, fin: animal.colors[5], floating: true });
  });
}
