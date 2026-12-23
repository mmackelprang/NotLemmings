import { HEIGHT, LAND, paintLand, type Level, type Shape } from '../sim/index.ts';
import type { Ctx } from './characters.ts';

/** The most that is worn off an underside, a side and a top, in units. Feet stand on tops, so those stay. */
const WEAR = { under: 5, side: 2.4, top: 0.9 };
const STEP = 4;

/** Runs smoothly between 0 and 1 along an edge. */
export function rough(at: number, seed: number): number {
  return 0.5 + (Math.sin(at * 0.13 + seed) + Math.sin(at * 0.31 + seed * 2.3) * 0.7) / 3.4;
}

/** How far a rounded corner cuts in, `s` units along from it. */
function round(s: number, r: number): number {
  return s < r ? r - Math.sqrt(r * r - (r - s) ** 2) : 0;
}

/**
 * Draws the level's shapes as weathered land. Only edges that meet the open are worn, and always
 * inwards, so nothing looks solid that is not, and pieces that touch leave no gap.
 */
export class Outline {
  readonly land: Uint8Array;
  private readonly width: number;

  constructor(level: Level) {
    this.width = level.width;
    this.land = paintLand(level);
  }

  /** What is at a place in the level as it begins. Beyond the edges counts as neither open nor soft. */
  at(x: number, y: number): number {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    return i < 0 || i >= this.width || j < 0 || j >= HEIGHT ? -1 : this.land[j * this.width + i];
  }

  trace(g: Ctx, shape: Shape): void {
    g.beginPath();
    if (shape.kind === 'oval') {
      const [cx, cy, rx, ry] = shape.at;
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    } else if (shape.kind === 'poly') {
      for (let i = 0; i < shape.at.length; i += 2) g.lineTo(shape.at[i], shape.at[i + 1]);
    } else if (shape.of === 'crystal') g.rect(...shape.at);
    else this.rect(g, shape.at, shape.of === 'cut');
    g.fill();
  }

  private rect(g: Ctx, [x, y, w, h]: readonly [number, number, number, number], cut: boolean): void {
    // A cut wears away the land around it. Anything else is worn away itself.
    const wears = (px: number, py: number): boolean => this.at(px, py) === (cut ? LAND.soft : LAND.empty);
    const way = cut ? -1 : 1;
    const [right, bottom] = [x + w, y + h];
    const under = Math.min(WEAR.under, h * 0.22);
    const side = Math.min(WEAR.side, w * 0.14);
    const [small, big] = [Math.min(4, w * 0.3, h * 0.3), Math.min(10, w * 0.4, h * 0.42)];
    const corner = (left: boolean, top: boolean): number => {
      const [cx, cy] = [left ? x - 1 : right, top ? y - 1 : bottom];
      const open = wears(cx, top ? y : bottom - 1) && wears(left ? x : right - 1, cy);
      return cut || !open ? 0 : top ? small : big;
    };
    const [tl, tr, bl, br] = [
      corner(true, true),
      corner(false, true),
      corner(true, false),
      corner(false, false),
    ];
    const along = (from: number, to: number, put: (at: number) => void): void => {
      const steps = Math.max(1, Math.ceil(Math.abs(to - from) / STEP));
      for (let i = 0; i <= steps; i++) put(from + ((to - from) * i) / steps);
    };
    /** Side edges start straight where they leave a corner. */
    const edge = (at: number, seed: number): number =>
      side * rough(at, seed) * Math.min(1, (at - y) / 8, (bottom - at) / 8);

    along(x, right, (at) => {
      const top = !cut && wears(at === right ? at - 1 : at, y - 1) ? WEAR.top * rough(at, y) : 0;
      const ceiling = cut && wears(at === right ? at - 1 : at, y - 1) ? 4 * rough(at, y) : 0;
      g.lineTo(at, y + top - ceiling + round(at - x, tl) + round(right - at, tr));
    });
    along(y + tr, bottom - br, (at) => {
      g.lineTo(right - (wears(right, Math.min(at, bottom - 1)) ? way * edge(at, right) : 0), at);
    });
    along(right, x, (at) => {
      const worn = !cut && wears(at === right ? at - 1 : at, bottom) ? under * rough(at, bottom) : 0;
      g.lineTo(
        at,
        bottom -
          Math.max(
            worn * Math.min(1, (at - x) / 8 + 0.2, (right - at) / 8 + 0.2),
            round(at - x, bl),
            round(right - at, br),
          ),
      );
    });
    along(bottom - bl, y + tl, (at) => {
      g.lineTo(x + (wears(x - 1, Math.min(at, bottom - 1)) ? way * edge(at, x) : 0), at);
    });
  }
}
