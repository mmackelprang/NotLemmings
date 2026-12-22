import { HEIGHT } from './constants.ts';
import { LAND, type Level, type Material, type Shape } from './types.ts';

const PAINT = { soft: LAND.soft, crystal: LAND.crystal, cut: LAND.empty } as const satisfies Record<
  Material,
  number
>;

export function inShape(shape: Shape, x: number, y: number): boolean {
  switch (shape.kind) {
    case 'rect': {
      const [left, top, w, h] = shape.at;
      return x >= left && x < left + w && y >= top && y < top + h;
    }
    case 'oval': {
      const [cx, cy, rx, ry] = shape.at;
      return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
    }
    case 'poly': {
      const at = shape.at;
      let inside = false;
      for (let i = 0, j = at.length - 2; i < at.length; j = i, i += 2) {
        const [ax, ay, bx, by] = [at[i], at[i + 1], at[j], at[j + 1]];
        if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      }
      return inside;
    }
  }
}

/** The land as a level begins, row by row from the top. A cell belongs to a shape if its centre does. */
export function paintLand(level: Level): Uint8Array {
  const land = new Uint8Array(level.width * HEIGHT);
  for (const shape of level.shapes) {
    const value = PAINT[shape.of];
    for (let y = 0; y < HEIGHT; y++) {
      for (let x = 0; x < level.width; x++) {
        if (inShape(shape, x + 0.5, y + 0.5)) land[y * level.width + x] = value;
      }
    }
  }
  return land;
}
