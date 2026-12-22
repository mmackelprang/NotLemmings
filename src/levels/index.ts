import type { Level } from '../sim/index.ts';
import { MOONLIGHT_BEACH } from './moonlight-beach.ts';

/** Indexed by `Level.world`. */
export const WORLDS = ['Moonlight Beach', 'Coral Caves', 'Sandcastle Bay'] as const;

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = [...MOONLIGHT_BEACH];
