import type { SimState } from '../sim/index.ts';
import type { Camera } from './camera.ts';

/** The leader is kept between these parts of the way across the screen. */
const NEAR = 0.25;
const FAR = 0.75;
/** How quickly the view catches up. Higher is quicker. */
const EAGER = 4;
/** After moving the view themselves, the player keeps it for at least this many seconds. */
const HANDS_OFF = 3;

/**
 * Keeps the fish at the front in view when the level is wider than the screen. A player who moves
 * the view takes charge of it, until someone reaches the pool and it is time to watch them arrive.
 */
export class Follow {
  private leading = true;
  private sinceMoved = 0;
  private home = 0;

  /** The player moved the view. */
  letGo(): void {
    this.leading = false;
    this.sinceMoved = 0;
  }

  /** Time has jumped, or the level has started again. */
  reset(): void {
    this.leading = true;
  }

  update(camera: Camera, sim: SimState, seconds: number): void {
    this.sinceMoved += seconds;
    if (sim.home > this.home && this.sinceMoved > HANDS_OFF) this.leading = true;
    this.home = sim.home;
    if (!this.leading) return;
    // The first to arrive leads. Guards stay behind, so they never do.
    const going = sim.crowd.filter(({ state }) => state !== 'home' && state !== 'lost' && state !== 'guard');
    if (going.length === 0) return;
    // Once the way is open, watch the pool while anyone is near it. The next in line may be far behind.
    const { pool } = sim.level;
    const arriving = sim.home > 0 && going.some((c) => Math.abs(c.x - pool.x) < camera.seen / 2);
    const at = (arriving ? pool.x : going[0].x) - camera.left;
    const past = Math.min(0, at - camera.seen * NEAR) + Math.max(0, at - camera.seen * FAR);
    if (past !== 0) camera.pan(past * (1 - Math.exp(-EAGER * seconds)));
  }
}
