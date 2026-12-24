// The contracts every part of the game builds against (ARCHITECTURE section 3).
// Changing anything here affects every other part, so agree it first.

export type Job = 'tunnel' | 'dig' | 'slope' | 'stairs' | 'guard' | 'suckers' | 'balloon' | 'sneeze';

/** Left or right. */
export type Dir = 1 | -1;

export type State =
  | 'walk'
  | 'fall'
  /** Thrown up by a blowhole. */
  | 'toss'
  | 'climb'
  | 'tunnel'
  | 'dig'
  | 'slope'
  | 'stairs'
  /** Out of planks, and can still be told to carry on. */
  | 'shrug'
  | 'guard'
  /** Safe in the pool. */
  | 'home'
  | 'lost';

/** Why a Grunion was lost. `bump` is a long fall, and `bottom` is falling out of the world. */
export type Lost = 'bump' | 'bottom' | 'urchin' | 'crab' | 'sneeze';

/** What a land cell holds. The numbers are what `Sim.land` stores. */
export const LAND = { empty: 0, soft: 1, crystal: 2, plank: 3 } as const;
export type Land = (typeof LAND)[keyof typeof LAND];

/** `soft` can be dug, `crystal` is sea glass and cannot, `cut` removes what is there. */
export type Material = 'soft' | 'crystal' | 'cut';

/** A piece of terrain. Later pieces paint over earlier ones. */
export type Shape = { of: Material } & (
  | { kind: 'rect'; at: readonly [x: number, y: number, w: number, h: number] }
  | { kind: 'oval'; at: readonly [cx: number, cy: number, rx: number, ry: number] }
  /** Corners as x, y pairs. */
  | { kind: 'poly'; at: readonly number[] }
);

/** One step of a worked solution: give `job` to the first Grunion that fits. */
export interface PlanStep {
  job: Job | 'free';
  /** Only a walker at exactly this x. */
  x?: number;
  dir?: Dir;
  /** Only a walker with its feet between these heights, both included. */
  y?: readonly [top: number, bottom: number];
  /** Only the stair builder who has just run out of planks. */
  shrug?: true;
  /** How many Grunions get the job. One if left out. */
  times?: number;
  /** Ticks to wait after the previous step. */
  wait?: number;
}

export interface Level {
  name: string;
  /** 0 Moonlight Beach, 1 Coral Caves, 2 Sandcastle Bay, 3 Driftwood Harbor, 4 Blowhole Point. */
  world: 0 | 1 | 2 | 3 | 4;
  tip: string;
  /** At least 640. Every level is `HEIGHT` high. */
  width: number;
  /** Where they come in, and which way they set off. */
  spawn: { x: number; y: number; dir: Dir };
  pool: { x: number; y: number };
  count: number;
  goal: number;
  /** The three-star number, where saving everyone is impossible. */
  best?: number;
  seconds: number;
  /** Starting pace, and the lowest the player can set. */
  pace: number;
  jobs: Partial<Record<Job, number>>;
  shapes: readonly Shape[];
  urchins?: readonly (readonly [x: number, y: number, w: number, h: number])[];
  crabs?: readonly { x: number; y: number }[];
  /** Blowholes, on the surface of the land. */
  vents?: readonly { x: number; y: number }[];
  plan: readonly PlanStep[];
}

export interface Grunion {
  /** Its place in `Sim.crowd`. Never changes. */
  readonly id: number;
  /** The point under its feet. */
  x: number;
  y: number;
  dir: Dir;
  state: State;
  /** Ticks in the current state. */
  t: number;
  /** Units dropped in the current fall. */
  fallen: number;
  suckers: boolean;
  balloon: boolean;
  /** Has a spade ready and will tunnel into the next soft wall. */
  eager: boolean;
  /** Planks left to lay. */
  planks: number;
  /** Ticks until the sneeze, or 0. */
  sneeze: number;
  /** Set when `state` is `lost`. */
  lost?: Lost;
}

/**
 * A change to the land after the level began. The view applies these to its own
 * drawing, so the shapes here are the only record of what was dug and built.
 *
 * `Sim.edits` only ever grows. Undo makes a new `Sim`, so a different list means
 * starting again from the level's own land.
 */
export type Edit =
  /** Empties cells whose centre is within `r` of x, y. Leaves sea glass alone. `x` can be a half. */
  | { kind: 'hole'; x: number; y: number; r: number }
  /** Empties cells from x, y up to but not including x + w, y + h. Leaves sea glass alone. */
  | { kind: 'slot'; x: number; y: number; w: number; h: number }
  /** Fills the empty cells of the same kind of rectangle with plank. `n` counts down from `PLANKS` to 1. */
  | { kind: 'plank'; x: number; y: number; w: number; h: number; n: number };

/** What the player did, and `Sim.tick` when they did it. A list of these replays a whole game. */
export type Command =
  | { t: number; do: 'job'; id: number; job: Job | 'free' }
  | { t: number; do: 'pace'; value: number }
  /** Give up: everyone sneezes. */
  | { t: number; do: 'wake' };

/** Something worth hearing or seeing. A lost Grunion is announced by the reason. */
export interface SimEvent {
  kind:
    | 'spawn'
    | 'job'
    | 'plank'
    | 'lastplanks'
    /** Digging of any kind. */
    | 'dig'
    /** A tool met sea glass. */
    | 'clink'
    /** A sneeze blew a hole. */
    | 'boom'
    | 'home'
    /** A blowhole threw someone up. */
    | 'toss'
    | Lost;
  x: number;
  y: number;
}
