import { HEIGHT, LAND, type Edit, type Level, type SimState } from '../sim/index.ts';
import type { Ctx } from './characters.ts';
import { Outline, rough } from './outline.ts';
import { noise } from './paint.ts';
import type { Look } from './scenery.ts';

/** Canvas pixels for each unit of land. */
const DETAIL = 3;
/** Things hanging from an underside start this far up, where the land is sure to cover their roots. */
const WORN = 5;

function sheet(w: number): Ctx {
  const canvas = document.createElement('canvas');
  canvas.width = w * DETAIL;
  canvas.height = HEIGHT * DETAIL;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('This browser cannot draw on a canvas');
  g.scale(DETAIL, DETAIL);
  return g;
}

function copy(to: Ctx, from: Ctx): void {
  to.save();
  to.setTransform(1, 0, 0, 1, 0, 0);
  to.globalCompositeOperation = 'copy';
  to.drawImage(from.canvas, 0, 0);
  to.restore();
}

/** Sea glass, or green crystal: a mass of uneven facets, the same in every theme so that it is recognised. */
function crystal(g: Ctx, w: number): void {
  const facets = ['#3fcf9f', '#8ff2cb', '#27b08a', '#57dcb0', '#1c9478', '#c4ffe9'];
  const size = 10;
  const corner = (i: number, j: number): [number, number] => [
    (i + (noise(i * 7 + j * 31) - 0.5) * 0.9) * size,
    (j + (noise(i * 13 + j * 17 + 5) - 0.5) * 0.9) * size,
  ];
  for (let j = 0; j <= HEIGHT / size; j++)
    for (let i = 0; i <= w / size; i++) {
      const [a, b, c, d] = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      for (const [n, three] of [
        [0, [a, b, c]],
        [1, [a, c, d]],
      ] as const) {
        g.fillStyle = g.strokeStyle = facets[Math.floor(noise(i * 5 + j * 11 + n * 3) * facets.length)];
        g.lineWidth = 0.4;
        g.beginPath();
        for (const [x, y] of three) g.lineTo(x, y);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
}

/** Points of crystal along a block's edges: up into the soft land, where they go when it is dug, and down into the open. */
function shards(
  soft: Ctx,
  glass: Ctx,
  outline: Outline,
  [x, y, w, h]: readonly [number, number, number, number],
): void {
  for (let at = x + 3; at < x + w - 2; at += 4 + noise(at) * 4) {
    const half = 2 + noise(at + 1) * 1.8;
    const lean = (noise(at + 2) - 0.5) * 4;
    for (const [g, edge, tip, wanted, beyond] of [
      [soft, y + 0.5, y - 2 - noise(at + 3) * 3, LAND.soft, y - 1],
      [glass, y + h - 0.5, y + h + 1.5 + noise(at + 4) ** 2 * 7, LAND.empty, y + h],
    ] as const) {
      if (outline.at(at, beyond) !== wanted) continue;
      for (const [color, from] of [
        ['#27b08a', -half],
        ['#8ff2cb', -half * 0.1],
      ] as const) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(at + from, edge);
        g.lineTo(at + lean, tip);
        g.lineTo(at + half, edge);
        g.fill();
      }
    }
  }
  // Short ones at the sides
  for (const [edge, way] of [
    [x, -1],
    [x + w, 1],
  ] as const)
    for (let at = y + 1.5; at < y + h - 1; at += 3.5) {
      if (outline.at(edge + (way < 0 ? -1 : 0), at) !== LAND.empty) continue;
      glass.fillStyle = noise(at + edge) > 0.5 ? '#27b08a' : '#8ff2cb';
      glass.beginPath();
      glass.moveTo(edge - way * 0.5, at - 1.5);
      glass.lineTo(edge + way * (1.2 + noise(at) * 2.4), at + 1.5);
      glass.lineTo(edge - way * 0.5, at + 2.5);
      glass.fill();
    }
}

/** Something growing at a place, up from a top or down from an underside. */
interface Sprout {
  x: number;
  y: number;
  up: boolean;
  /** Which of the pictures to use. */
  kind: number;
}

/** Pictures of growing things, `KINDS` for tops and as many for undersides, each in a box this big in units. */
const KINDS = 6;
const BOX = { w: 24, h: 20, fine: 4 };

function pictures(look: Look): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = KINDS * BOX.w * BOX.fine;
  canvas.height = 2 * BOX.h * BOX.fine;
  const g = canvas.getContext('2d');
  for (let i = 0; g && i < KINDS; i++)
    for (const [row, grow] of [look.tufts, look.hangs].entries()) {
      const foot = row === 0 ? BOX.h - 2 : BOX.h + 2;
      g.setTransform(BOX.fine, 0, 0, BOX.fine, (i + 0.5) * BOX.w * BOX.fine, foot * BOX.fine);
      // Low enough on the ground to leave the crowd's feet in view
      if (row === 0) g.scale(0.72, 0.72);
      grow(g, i);
    }
  return canvas;
}

/**
 * The land as a picture. It starts from the same shapes as the simulation and applies the same
 * edits. Edges are worn a little, but only ever inwards, so what looks solid is solid (ARCHITECTURE D4).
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
  /** All of it together, with what grows on it. Only the part around a new edit is painted again. */
  private readonly whole: Ctx;
  private readonly sprouts: readonly Sprout[];
  private readonly pictures: HTMLCanvasElement;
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
    this.whole = sheet(w);

    const outline = new Outline(level);
    for (const shape of level.shapes) {
      const own = shape.of === 'cut' ? undefined : shape.of === 'crystal' ? this.glass : this.firstSoft;
      for (const g of [this.firstSoft, this.glass]) {
        g.globalCompositeOperation = g === own ? 'source-over' : 'destination-out';
        outline.trace(g, shape);
      }
    }
    copy(this.firstRim, this.firstSoft);
    this.firstRim.globalCompositeOperation = 'source-in';
    this.firstRim.fillStyle = look.rim;
    this.firstRim.fillRect(0, 0, w, HEIGHT);

    this.firstSoft.globalCompositeOperation = 'source-atop';
    look.paint(this.firstSoft, w);
    // A thick top layer, and shadow gathering underneath, make it look round and heavy.
    for (const [down, color] of [
      [4, `${look.turf}d0`],
      [-4, '#1a0f3a40'],
      [-10, '#1a0f3a30'],
    ] as const)
      this.band(down, color);
    const shade = this.firstSoft.createLinearGradient(0, 60, 0, HEIGHT);
    shade.addColorStop(0, '#1a0f3a00');
    shade.addColorStop(1, '#1a0f3a50');
    this.firstSoft.fillStyle = shade;
    this.firstSoft.fillRect(0, 0, w, HEIGHT);
    const blocks = level.shapes.filter((shape) => shape.of === 'crystal');
    if (blocks.length > 0) {
      this.glass.globalCompositeOperation = 'source-atop';
      crystal(this.glass, w);
      this.glass.globalCompositeOperation = 'source-over';
      for (const shape of blocks)
        if (shape.kind === 'rect') shards(this.firstSoft, this.glass, outline, shape.at);
    }
    this.sprouts = [...this.sow(outline)];
    this.pictures = pictures(look);
  }

  /** Tints the part of the land within this many units of a top. Below nothing, of an underside. */
  private band(down: number, color: string): void {
    const spare = this.rim;
    const w = this.level.width;
    copy(spare, this.firstSoft);
    spare.globalCompositeOperation = 'destination-out';
    spare.drawImage(this.firstSoft.canvas, 0, down, w, HEIGHT);
    // Crystal is land too, so there is no top or underside where the two meet.
    spare.drawImage(this.glass.canvas, 0, down, w, HEIGHT);
    // Nor is the bottom of the world an underside.
    spare.fillStyle = '#000';
    if (down < 0) spare.fillRect(0, HEIGHT + down, w, -down);
    spare.globalCompositeOperation = 'source-in';
    spare.fillStyle = color;
    spare.fillRect(0, 0, w, HEIGHT);
    this.firstSoft.globalCompositeOperation = 'source-atop';
    this.firstSoft.drawImage(spare.canvas, 0, 0, w, HEIGHT);
  }

  /** Finds places for things to grow: on tops, and under anything with room below. */
  private *sow(outline: Outline): Generator<Sprout> {
    for (let x = 5, i = 0; x < this.level.width - 4; x += 8 + Math.floor(noise(i) * 13), i++)
      for (let y = 1; y < HEIGHT; y++) {
        const [above, here] = [outline.at(x, y - 1), outline.at(x, y)];
        const kind = Math.floor(noise(x * 3 + y) * KINDS);
        if (above === LAND.empty && here === LAND.soft) yield { x, y, up: true, kind };
        if (above === LAND.soft && here === LAND.empty) yield { x, y, up: false, kind };
      }
  }

  /** Draws the land in units, with the world's corner at (0, 0). */
  draw(g: Ctx, sim: SimState): void {
    this.catchUp(sim);
    g.drawImage(this.whole.canvas, 0, 0, this.level.width, HEIGHT);
  }

  /** Puts the layers together again between these places. */
  private compose(sim: SimState, left: number, top: number, right: number, bottom: number): void {
    const { whole: g } = this;
    const w = this.level.width;
    g.save();
    g.beginPath();
    g.rect(left, top, right - left, bottom - top);
    g.clip();
    g.clearRect(left, top, right - left, bottom - top);
    this.grow(g, sim, false);
    // The edge peeks out above the land, so fresh tunnels have a clear floor.
    g.drawImage(this.rim.canvas, 0, -1.8, w, HEIGHT);
    this.grow(g, sim, true);
    g.drawImage(this.soft.canvas, 0, 0, w, HEIGHT);
    g.drawImage(this.glass.canvas, 0, 0, w, HEIGHT);
    g.restore();
  }

  /** Things grow behind the land, so their roots do not show. They go when the land they grow on is dug. */
  private grow(g: Ctx, sim: SimState, wanted: boolean): void {
    const w = this.level.width;
    const { w: bw, h: bh, fine } = BOX;
    for (const { x, y, up, kind } of this.sprouts) {
      if (up !== wanted) continue;
      const [own, open] = up ? [y, y - 1] : [y - 1, y];
      if (sim.land[own * w + x] !== LAND.soft || sim.land[open * w + x] !== LAND.empty) continue;
      // Too thin a floor would let the roots poke up through it.
      if (!up && sim.land[(y - WORN - 2) * w + x] !== LAND.soft) continue;
      // Undersides are worn, so what hangs there starts a little higher.
      const top = up ? y - bh + 2 : y - WORN - 2;
      const from = up ? 0 : bh * fine;
      g.drawImage(this.pictures, kind * bw * fine, from, bw * fine, bh * fine, x + 0.5 - bw / 2, top, bw, bh);
    }
  }

  /** Gives the memory back. Phones allow only so much canvas, and are slow to free it themselves. */
  dispose(): void {
    for (const { canvas } of [
      this.firstSoft,
      this.firstRim,
      this.soft,
      this.rim,
      this.glass,
      this.whole,
      { canvas: this.pictures },
    ]) {
      canvas.width = canvas.height = 0;
    }
  }

  /** For tests: 1 for each cell that looks solid, laid out like `Sim.land`. */
  solid(sim: SimState): Uint8Array {
    this.catchUp(sim);
    const w = this.level.width;
    const layers = [this.soft, this.glass].map((g) => g.getImageData(0, 0, w * DETAIL, HEIGHT * DETAIL).data);
    const middle = Math.floor(DETAIL / 2);
    return Uint8Array.from({ length: w * HEIGHT }, (_, i) => {
      const x = (i % w) * DETAIL + middle;
      const y = Math.floor(i / w) * DETAIL + middle;
      return layers.some((data) => data[(y * w * DETAIL + x) * 4 + 3] > 127) ? 1 : 0;
    });
  }

  private catchUp(sim: SimState): void {
    const { edits } = sim;
    const fresh = this.edits !== edits;
    if (!fresh && this.applied === edits.length) return;
    if (fresh) {
      copy(this.soft, this.firstSoft);
      copy(this.rim, this.firstRim);
      this.edits = edits;
      this.applied = 0;
    }
    let [left, top, right, bottom] = fresh ? [0, 0, this.level.width, HEIGHT] : [Infinity, Infinity, 0, 0];
    for (; this.applied < edits.length; this.applied++) {
      const e = edits[this.applied];
      this.apply(e);
      const [x, y, w, h] =
        e.kind === 'hole' ? [e.x - e.r, e.y - e.r, 2 * e.r, 2 * e.r] : [e.x, e.y, e.w, e.h];
      // Wide enough for whatever grew there
      left = Math.min(left, Math.floor(x) - BOX.w);
      top = Math.min(top, Math.floor(y) - BOX.w);
      right = Math.max(right, Math.ceil(x + w) + BOX.w);
      bottom = Math.max(bottom, Math.ceil(y + h) + BOX.w);
    }
    this.compose(sim, left, top, right, bottom);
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
      else {
        // A shaft wanders at its sides. A hair taller, so no lines are left between one row and the next.
        const wide = 1.6 * rough(e.y * 2.5, e.x);
        g.rect(e.x - wide, e.y - 0.2, e.w + 2 * wide, e.h + 0.4);
      }
      g.fill();
    }
  }
}
