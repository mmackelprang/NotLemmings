import type { Job, Level } from '../sim/index.ts';

/** Something the player can hand out: a job, or letting a guard go. */
export type Tool = Job | 'free';

interface Words {
  name: string;
  what: string;
}

export const WORDS: Record<Tool, Words> = {
  tunnel: { name: 'Tunnel', what: 'Digs sideways through the next soft wall' },
  dig: { name: 'Dig', what: 'Digs straight down' },
  slope: { name: 'Slope', what: 'Digs a ramp downhill' },
  stairs: { name: 'Stairs', what: 'Lays twelve driftwood planks as a staircase' },
  guard: { name: 'Guard', what: 'Holds up a surfboard and turns everyone back' },
  suckers: { name: 'Suckers', what: 'Climbs straight up walls, for good' },
  balloon: { name: 'Balloon', what: 'Floats down gently from any height' },
  sneeze: { name: 'Sneeze', what: 'Blows a round hole, and drifts off in a bubble' },
  free: { name: 'Let go', what: 'Sends a guard walking again' },
};

const ORDER = Object.keys(WORDS) as Tool[];

/** The buttons a level needs, in the order they are shown. */
export function toolsFor(level: Level): Tool[] {
  return ORDER.filter((tool) => (level.jobs[tool === 'free' ? 'guard' : tool] ?? 0) > 0);
}
