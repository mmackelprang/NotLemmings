import type { FiveTunes } from '../audio/tunes.ts';
import type { Animal, Ctx } from '../view/characters.ts';
import type { Entrance } from '../view/entrances.ts';
import type { Look, Scene } from '../view/scenery.ts';
import type { Vent } from '../view/vents.ts';

export const THEME_IDS = ['grunions', 'dodos', 'meerkats'] as const;
export type ThemeId = (typeof THEME_IDS)[number];

/**
 * Who is walking, where, to what music, and what it is all called. A theme changes only what is seen, heard and read. The
 * land, the rules and the stars are the same in every one, so nothing here may reach the simulation.
 */
export interface Theme {
  id: ThemeId;
  animal: Animal;
  /** Where they are going. Stands on (0, 0), up to 27 either side and about 34 high. */
  home: (g: Ctx, t: number) => void;
  /** Lets them in. */
  entrance: Entrance;
  /** Grabs whoever walks past on either side. Stands on (0, 0). */
  grabber: (g: Ctx, t: number, busy: boolean) => void;
  /** One of a bed of prickly things to fall into. `r` is about 8. */
  spike: (g: Ctx, x: number, y: number, r: number, t: number) => void;
  /** Tosses up whoever walks onto it. */
  vent: Vent;
  /** The colours of what comes out of it. */
  spray: readonly string[];
  /** Sparks for getting home, and for falling on a spike. */
  splash: readonly string[];
  prick: readonly string[];
  planks: readonly [string, string, string];
  /** Indexed by `Level.world`. */
  looks: readonly [Look, Look, Look, Look, Look];
  /** What is far off in each level, in playing order. */
  scenes: readonly Scene[];
  tunes: FiveTunes;
  words: Words;
}

export interface Words {
  /** The name of the game. */
  title: string;
  one: string;
  many: string;
  tagline: string;
  /** What a screen reader calls the picture of the level. */
  place: string;
  home: string;
  /** For winning without a full score. */
  cheer: string;
  /** What these jobs do. The others do the same in every theme. */
  stairs: string;
  guard: string;
  worlds: readonly [string, string, string, string, string];
  /** In playing order. */
  levels: readonly { name: string; tip: string }[];
}
