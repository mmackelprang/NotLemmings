import type { Level } from './types.ts';

/** How many stars a number of safe Grunions is worth (SPEC section 3.6). */
export function stars({ goal, count, best = count }: Level, home: number): 0 | 1 | 2 | 3 {
  if (home < goal) return 0;
  if (home >= best) return 3;
  return home >= (goal + best) / 2 ? 2 : 1;
}
