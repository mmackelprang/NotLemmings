import type { Level } from '../sim/index.ts';
import { BLOWHOLE_POINT } from './blowhole-point.ts';
import { CORAL_CAVES } from './coral-caves.ts';
import { DRIFTWOOD_HARBOR } from './driftwood-harbor.ts';
import { MOONLIGHT_BEACH } from './moonlight-beach.ts';
import { SANDCASTLE_BAY } from './sandcastle-bay.ts';

/** Indexed by `Level.world`. */
export const WORLDS = [
  'Moonlight Beach',
  'Coral Caves',
  'Sandcastle Bay',
  'Driftwood Harbor',
  'Blowhole Point',
] as const;

/** Every level, in playing order. */
export const LEVELS: readonly Level[] = [
  ...MOONLIGHT_BEACH,
  ...CORAL_CAVES,
  ...SANDCASTLE_BAY,
  ...DRIFTWOOD_HARBOR,
  ...BLOWHOLE_POINT,
];
