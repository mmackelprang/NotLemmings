import type { SimState } from '../sim/index.ts';
import type { Camera } from './camera.ts';

/** The leader is kept between these parts of the way across the screen. */
const NEAR = 0.25;
const FAR = 0.75;
/** How quickly the view catches up. Higher is quicker. */
const EAGER = 4;
/** A player who has taken charge of the view keeps it until they have done nothing for this many seconds. */
const HANDS_OFF = 6;

/**
 * Keeps the fish at the front in view when the level is wider than the screen. A player who moves
 * the view takes charge of it. They keep it until they pause for a while and someone reaches the pool,
 * when it is time to watch them arrive.
 */
export class Follow {
  private leading = true;
  private idle = 0;
  /** The one to follow, or undefined for whoever is in front. */
  private who: number | undefined;
  private home = 0;

  /** The player moved the view. */
  letGo(): void {
    this.leading = false;
    this.idle = 0;
  }

  /**
   * Someone was given a job. The view goes with them, unless it is a job that everyone needs. Then
   * it stays, because the next one to need it is coming.
   */
  gave(id: number, everyone: boolean): void {
    if (everyone) {
      this.letGo();
      return;
    }
    this.who = id;
    this.leading = true;
  }

  /** Time has jumped, or the level has started again. */
  reset(): void {
    this.leading = true;
    this.who = undefined;
  }

  /** `speed` is how many times faster than normal the game is running. */
  update(camera: Camera, sim: SimState, seconds: number, speed = 1): void {
    this.idle += seconds * speed;
    if (sim.home > this.home && this.idle > HANDS_OFF) this.leading = true;
    this.home = sim.home;
    // The first to arrive leads. Guards stay behind, so they never do.
    const going = sim.crowd.filter(({ state }) => state !== 'home' && state !== 'lost' && state !== 'guard');
    if (!this.leading || (going.length === 0 && sim.home === 0)) return;
    const chosen = going.find((c) => c.id === this.who);
    if (!chosen) this.who = undefined;
    // Once the way is open, watch the pool while anyone is near it. The next in line may be far behind.
    const { pool } = sim.level;
    const arriving =
      !chosen &&
      sim.home > 0 &&
      (going.length === 0 || going.some((c) => Math.abs(c.x - pool.x) < camera.seen / 2));
    const at = (arriving ? pool.x : (chosen ?? going[0]).x) - camera.left;
    const past = Math.min(0, at - camera.seen * NEAR) + Math.max(0, at - camera.seen * FAR);
    if (past !== 0) camera.pan(past * (1 - Math.exp(-EAGER * seconds)));
  }
}
