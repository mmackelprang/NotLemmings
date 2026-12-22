import type { Grunion, SimState } from '../sim/index.ts';
import type { Camera } from '../view/camera.ts';
import type { Tool } from './jobs.ts';

/** How far a tap reaches: the larger of these (SPEC section 5). */
const REACH_UNITS = 16;
const REACH_PIXELS = 34;
/** From the feet up to the middle of a Grunion. */
const MIDDLE = 7;

/** The Grunion nearest to a point on the canvas that can take this job. */
export function aim(sim: SimState, camera: Camera, tool: Tool, px: number, py: number): Grunion | undefined {
  const { x, y } = camera.toWorld(px, py);
  let best: Grunion | undefined;
  let nearest = Math.max(REACH_UNITS, REACH_PIXELS / camera.scale);
  for (const c of sim.crowd) {
    if (!sim.can(c, tool)) continue;
    const away = Math.hypot(c.x - x, c.y - MIDDLE - y);
    if (away > nearest) continue;
    best = c;
    nearest = away;
  }
  return best;
}
