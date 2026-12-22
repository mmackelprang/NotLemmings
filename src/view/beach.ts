// The empty beach. A placeholder until task 2.2 draws real levels.
import { HEIGHT } from '../sim/index.ts';

/** Where the sand begins, in units. The first level's beach is at this height too. */
const SAND = 240;

/** A fixed scatter of numbers from 0 to 1, so the stars stay put when the window changes. */
function scatter(i: number): number {
  const v = Math.sin(i * 91.7 + 4.3) * 24634.6;
  return v - Math.floor(v);
}

/** Draws the beach over an area `w` by `h` in page pixels. */
export function drawBeach(g: CanvasRenderingContext2D, w: number, h: number): void {
  const shore = (h * SAND) / HEIGHT;
  const horizon = h * 0.5;

  const sky = g.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#0b2545');
  sky.addColorStop(1, '#2a7f95');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);

  g.fillStyle = '#fff6d8';
  for (let i = 0; i < 70; i++) {
    g.globalAlpha = 0.35 + scatter(i + 100) * 0.55;
    g.beginPath();
    g.arc(scatter(i) * w, scatter(i + 200) * horizon * 0.95, 0.7 + scatter(i + 300) * 1.3, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;

  const moon = { x: w * 0.22, y: h * 0.2, r: Math.min(w, h) * 0.085 };
  const halo = g.createRadialGradient(moon.x, moon.y, moon.r * 0.6, moon.x, moon.y, moon.r * 3.2);
  halo.addColorStop(0, '#fff3c455');
  halo.addColorStop(1, '#fff3c400');
  g.fillStyle = halo;
  g.fillRect(0, 0, w, horizon);
  g.fillStyle = '#fff3c4';
  g.beginPath();
  g.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  g.fill();

  const sea = g.createLinearGradient(0, horizon, 0, shore);
  sea.addColorStop(0, '#2f9fb0');
  sea.addColorStop(1, '#0f4666');
  g.fillStyle = sea;
  g.fillRect(0, horizon, w, shore - horizon);

  // The moon's path across the water.
  g.lineCap = 'round';
  g.strokeStyle = '#fff3c4a0';
  for (let i = 0; i < 24; i++) {
    const near = (i + 0.5) / 24;
    const x = moon.x + (scatter(i + 400) - 0.5) * moon.r * (1 + near * 4);
    const y = horizon + near * (shore - horizon);
    const half = 4 + near * 16;
    g.lineWidth = 1 + near * 1.6;
    g.beginPath();
    g.moveTo(x - half, y);
    g.quadraticCurveTo(x, y - 2.5, x + half, y);
    g.stroke();
  }

  // Sand, with the pale edge that every surface in the game will have.
  const edge = (y: number): void => {
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, y + Math.sin(x * 0.012) * 4);
    g.lineTo(w + 8, h);
    g.fill();
  };
  g.fillStyle = '#ffeec4';
  edge(shore - 3);
  const sand = g.createLinearGradient(0, shore, 0, h);
  sand.addColorStop(0, '#f0c988');
  sand.addColorStop(1, '#d2965a');
  g.fillStyle = sand;
  edge(shore);
}
