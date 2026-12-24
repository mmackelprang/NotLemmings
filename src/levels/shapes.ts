import type { Shape } from '../sim/index.ts';

// Short names that keep level files close to the way SPEC section 9 lists them.
type Four = [number, number, number, number];

export const soft = (...at: Four): Shape => ({ kind: 'rect', of: 'soft', at });
export const softOval = (...at: Four): Shape => ({ kind: 'oval', of: 'soft', at });
export const crystal = (...at: Four): Shape => ({ kind: 'rect', of: 'crystal', at });
export const cut = (...at: Four): Shape => ({ kind: 'rect', of: 'cut', at });
export const cutOval = (...at: Four): Shape => ({ kind: 'oval', of: 'cut', at });
/** Corners as x, y pairs. */
export const ramp = (...at: number[]): Shape => ({ kind: 'poly', of: 'soft', at });
