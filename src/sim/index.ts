// The simulation as other parts see it. Import from here, not from the files beside it.
export * from './constants.ts';
export { inShape, paintLand } from './land.ts';
export { Planner } from './planner.ts';
export { stars } from './stars.ts';
import type { Sim } from './sim.ts';

export { Sim } from './sim.ts';

/** A simulation to look at. Only the session moves it on or gives it commands, so nothing misses the log. */
export type SimState = Readonly<Omit<Sim, 'run' | 'step'>>;

export * from './types.ts';
