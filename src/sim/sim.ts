import { HEIGHT, TICKS } from './constants.ts';
import { paintLand } from './land.ts';
import { LAND, type Command, type Edit, type Grunion, type Job, type Level, type SimEvent } from './types.ts';

/**
 * The rules of the game. The same level and the same commands always play out the same way.
 *
 * STUB: the surface is final and the land is real, but nobody arrives and no job
 * can be given. Task 2.1 fills in `can`, `run` and `step`.
 */
export class Sim {
  readonly level: Level;
  /** No time limit. */
  readonly relaxed: boolean;
  /** `LAND` values, row by row from the top. */
  readonly land: Uint8Array;
  /** Everyone who has arrived. The index is the id, and the order never changes. */
  readonly crowd: Grunion[] = [];
  /** Every hole and plank, in order. */
  readonly edits: Edit[] = [];
  /** Jobs still to give. */
  readonly left: Record<Job, number>;
  /** Ticks until each crab in `level.crabs` can grab again. */
  readonly crabRest: number[];
  /**
   * Added to by `step` and `run`. Only the owner of the clock (session) empties it, after passing
   * the list to both the view and the sound. Events from a replay are thrown away.
   */
  events: SimEvent[] = [];
  tick = 0;
  pace: number;
  home = 0;
  gone = 0;
  /** The player has given up. */
  waking = false;
  over = false;

  constructor(level: Level, relaxed = false) {
    this.level = level;
    this.relaxed = relaxed;
    this.pace = level.pace;
    this.left = {
      tunnel: 0,
      dig: 0,
      slope: 0,
      stairs: 0,
      guard: 0,
      suckers: 0,
      balloon: 0,
      sneeze: 0,
      ...level.jobs,
    };
    this.crabRest = (level.crabs ?? []).map(() => 0);
    this.land = paintLand(level);
  }

  /** What is in a cell. Beyond the sides is sea glass, and above and below is open. */
  at(x: number, y: number): number {
    if (x < 0 || x >= this.level.width) return LAND.crystal;
    if (y < 0 || y >= HEIGHT) return LAND.empty;
    return this.land[y * this.level.width + x];
  }

  get spawned(): number {
    return this.crowd.length;
  }

  /** How many are on the land now. */
  get out(): number {
    return this.spawned - this.home - this.gone;
  }

  get secondsLeft(): number {
    return Math.max(0, this.level.seconds - this.tick / TICKS);
  }

  /** Whether this Grunion can take this job right now. */
  can(_grunion: Grunion, _job: Job | 'free'): boolean {
    return false;
  }

  /**
   * Carries out a command. Call it when `sim.tick === command.t`, before the next `step`, so a
   * command at tick 0 comes before the first step. One that is not allowed does nothing.
   */
  run(_command: Command): void {
    // Task 2.1
  }

  /**
   * Moves on by exactly one tick. The order is part of the contract, because it changes outcomes:
   *
   * 1. Raise the tick count, then release a new Grunion if one is due.
   * 2. Count down busy crabs.
   * 3. For each Grunion in id order: sneeze countdown, then its behaviour, then
   *    falling out, urchins, pool and crabs.
   * 4. Decide whether the level is over.
   *
   * Those who are home or lost only have `t` raised, which the view needs for their last
   * animation. Once `over` is true, this does nothing at all.
   */
  step(): void {
    this.tick++;
  }
}
