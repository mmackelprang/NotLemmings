import type { Job, Level } from '../sim/index.ts';
import type { Theme } from '../themes/theme.ts';

/** Something the player can hand out: a job, or letting a guard go. */
export type Tool = Job | 'free';

export const NAMES: Readonly<Record<Tool, string>> = {
  tunnel: 'Tunnel',
  dig: 'Dig',
  slope: 'Slope',
  stairs: 'Stairs',
  guard: 'Guard',
  suckers: 'Suckers',
  balloon: 'Balloon',
  sneeze: 'Sneeze',
  free: 'Let go',
};

/** What a job does, in a few words. */
export function whatFor(tool: Tool, { words }: Theme): string {
  return {
    tunnel: 'Digs sideways through the next soft wall',
    dig: 'Digs straight down',
    slope: 'Digs a ramp downhill',
    stairs: words.stairs,
    guard: words.guard,
    suckers: 'Climbs straight up walls, for good',
    balloon: 'Floats down gently from any height',
    sneeze: 'Blows a round hole, and drifts off in a bubble',
    free: 'Sends a guard walking again',
  }[tool];
}

/** Every tool, in the order they are shown. */
export const ORDER = Object.keys(NAMES) as Tool[];

/** The buttons a level needs, in the order they are shown. */
export function toolsFor(level: Level): Tool[] {
  return ORDER.filter((tool) => (level.jobs[tool === 'free' ? 'guard' : tool] ?? 0) > 0);
}
