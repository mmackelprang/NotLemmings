import { byId } from './dom.ts';
import { drawBeach } from './view/beach.ts';

/** Sharper than this costs frame rate and is hard to see (ARCHITECTURE section 5). */
const MAX_PIXEL_RATIO = 2;

const canvas = byId('beach', HTMLCanvasElement);
byId('build', HTMLParagraphElement).textContent = `Preview ${__COMMIT__}`;

function draw(): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const { clientWidth: w, clientHeight: h } = canvas;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  g.setTransform(ratio, 0, 0, ratio, 0, 0);
  drawBeach(g, w, h);
}

new ResizeObserver(draw).observe(canvas);
