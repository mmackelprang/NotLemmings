import { HEIGHT, type Edit, type Level, type Shape, type SimState } from '../sim/index.ts';
import type { Ctx } from './characters.ts';
import type { Look } from './scenery.ts';

/** Canvas pixels for each unit of land. */
const DETAIL = 3;

function sheet(w: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = w * DETAIL;
  canvas.height = HEIGHT * DETAIL;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('This browser cannot draw on a canvas');
  g.scale(DETAIL, DETAIL);
  return g;
}

function trace(g: Ctx, shape: Shape): void {
  g.beginPath();
  if (shape.kind === 'rect') g.rect(...shape.at);
  else if (shape.kind === 'oval') {
    const [cx, cy, rx, ry] = shape.at;
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  } else for (let i = 0; i < shape.at.length; i += 2) g.lineTo(shape.at[i], shape.at[i + 1]);
  g.fill();
}

function copy(to: Ctx, from: Ctx): void {
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.globalCompositeOperation = 'copy';
  to.drawImage(from.canvas, 0, 0);
  to.restore();
}

function seaGlass(g: Ctx, w: number): void {
  g.fillStyle = '#3fcf9f';
  g.fillRect(0, 0, w, HEIGHT);
  const facets = ['#8ff2cb', '#27b08a', '#d2ffec', '#1c9478'];
  for (let x = -10, i = 0; x < w; x += 9, i++) {
    g.fillStyle = facets[i % 4];
    for (let y = 0; y < HEIGHT; y += 16) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 9, y + 8);
      g.lineTo(x, y + 16);
      g.lineTo(x - 5, y + 8);
      g.fill();
    }
  }
}

/**
 * The land as a picture. It starts from the same shapes as the simulation and applies the same
 * edits, so what looks solid is solid (ARCHITECTURE D4).
 */
export class LandPicture {
  private readonly level: Level;
  private readonly planks: readonly string[];
  /** The soft land and its pale edge as the level begins. Undo starts again from these. */
  private readonly firstSoft: Ctx;
  private readonly firstRim: Ctx;
  private readonly soft: Ctx;
  private readonly rim: Ctx;
  private readonly glass: Ctx;
  private edits: readonly Edit[] | undefined;
  private applied = 0;

  constructor(level: Level, look: Look, planks: readonly string[]) {
    this.level = level;
    this.planks = planks;
    const w = level.width;
    this.firstSoft = sheet(w);
    this.firstRim = sheet(w);
    this.soft = sheet(w);
    this.rim = sheet(w);
    this.glass = sheet(w);

    for (const shape of level.shapes) {
      const own = shape.of === 'cut' ? undefined : shape.of === 'crystal' ? this.glass : this.firstSoft;
      for (const g of [this.firstSoft, this.glass]) {
        g.globalCompositeOperation = g === own ? 'source-over' : 'destination-out';
        trace(g, shape);
      }
    }
    copy(this.firstRim, this.firstSoft);
    this.firstRim.globalCompositeOperation = 'source-in';
    this.firstRim.fillStyle = look.rim;
    this.firstRim.fillRect(0, 0, w, HEIGHT);

    this.firstSoft.globalCompositeOperation = 'source-atop';
    look.paint(this.firstSoft, w);
    const shade = this.firstSoft.createLinearGradient(0, 60, 0, HEIGHT);
    shade.addColorStop(0, '#1a0f3a00');
    shade.addColorStop(1, '#1a0f3a50');
    this.firstSoft.fillStyle = shade;
    this.firstSoft.fillRect(0, 0, w, HEIGHT);
    this.glass.globalCompositeOperation = 'source-atop';
    seaGlass(this.glass, w);
  }

  /** Draws the land in units, with the world's corner at (0, 0). */
  draw(g: Ctx, sim: SimState): void {
    this.catchUp(sim.edits);
    const w = this.level.width;
    // The edge peeks out above the land, so fresh tunnels have a clear floor.
    g.drawImage(this.rim.canvas, 0, -1.8, w, HEIGHT);
    g.drawImage(this.soft.canvas, 0, 0, w, HEIGHT);
    g.drawImage(this.glass.canvas, 0, 0, w, HEIGHT);
  }

  /** Gives the memory back. Phones allow only so much canvas, and are slow to free it themselves. */
  dispose(): void {
    for (const { canvas } of [this.firstSoft, this.firstRim, this.soft, this.rim, this.glass]) {
      canvas.width = canvas.height = 0;
    }
  }

  /** For tests: 1 for each cell that looks solid, laid out like `Sim.land`. */
  solid(sim: SimState): Uint8Array {
    this.catchUp(sim.edits);
    const w = this.level.width;
    const layers = [this.soft, this.glass].map((g) => g.getImageData(0, 0, w * DETAIL, HEIGHT * DETAIL).data);
    const middle = Math.floor(DETAIL / 2);
    return Uint8Array.from({ length: w * HEIGHT }, (_, i) => {
      const x = (i % w) * DETAIL + middle;
      const y = Math.floor(i / w) * DETAIL + middle;
      return layers.some((data) => data[(y * w * DETAIL + x) * 4 + 3] > 127) ? 1 : 0;
    });
  }

  private catchUp(edits: readonly Edit[]): void {
    if (this.edits !== edits) {
      copy(this.soft, this.firstSoft);
      copy(this.rim, this.firstRim);
      this.edits = edits;
      this.applied = 0;
    }
    for (; this.applied < edits.length; this.applied++) this.apply(edits[this.applied]);
  }

  private apply(e: Edit): void {
    for (const g of [this.soft, this.rim]) {
      if (e.kind === 'plank') {
        g.globalCompositeOperation = 'source-over';
        g.fillStyle = g === this.rim ? '#ffe2b0' : this.planks[e.n % this.planks.length];
        g.fillRect(e.x, e.y, e.w, e.h);
        continue;
      }
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      g.beginPath();
      if (e.kind === 'hole') g.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      // A hair taller, so no lines are left between one row and the next.
      else g.rect(e.x, e.y - 0.2, e.w, e.h + 0.4);
      g.fill();
    }
  }
}
