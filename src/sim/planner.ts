import type { SimState } from './index.ts';
import type { Command, Grunion, PlanStep } from './types.ts';

/** Long enough into the shrug that the last plank is well and truly down. */
const SHRUGGED = 6;

function fits(sim: SimState, step: PlanStep, c: Grunion): boolean {
  if (!sim.can(c, step.job)) return false;
  if (step.job === 'free') return true;
  if (step.shrug) return c.state === 'shrug' && c.t > SHRUGGED;
  return (
    c.state === 'walk' &&
    (step.x === undefined || c.x === step.x) &&
    (step.dir === undefined || c.dir === step.dir) &&
    (step.y === undefined || (c.y >= step.y[0] && c.y <= step.y[1]))
  );
}

/** Turns a level's worked solution into commands, one at a time. */
export class Planner {
  private readonly plan: readonly PlanStep[];
  private step = 0;
  private times = 0;
  private last = 0;

  constructor(plan: readonly PlanStep[]) {
    this.plan = plan;
  }

  /** Every step has been carried out. */
  get finished(): boolean {
    return this.step >= this.plan.length;
  }

  /** What to do before the next tick, if anything. Assumes that it is then done. */
  next(sim: SimState): Command | undefined {
    if (this.finished) return undefined;
    const step = this.plan[this.step];
    if (sim.tick - this.last < (step.wait ?? 0)) return undefined;
    const c = sim.crowd.find((c) => fits(sim, step, c));
    if (!c) return undefined;
    this.last = sim.tick;
    if (++this.times >= (step.times ?? 1)) {
      this.step++;
      this.times = 0;
    }
    return { t: sim.tick, do: 'job', id: c.id, job: step.job };
  }
}
