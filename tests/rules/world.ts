import { soft } from '../../src/levels/shapes.ts';
import { Sim, type Grunion, type Job, type Level } from '../../src/sim/index.ts';

/** Height of the ground in `FLAT`. */
export const GROUND = 200;
export const FLAT = soft(0, GROUND, 640, 120);

/** A tiny level. One Grunion arrives on flat ground at x 100, and the pool is out of the way. */
export function world(changes: Partial<Level> = {}, relaxed = false): Sim {
  return new Sim(
    {
      name: 'Test',
      world: 0,
      tip: '',
      width: 640,
      spawn: { x: 100, y: GROUND, dir: 1 },
      pool: { x: 630, y: 20 },
      count: 1,
      goal: 1,
      seconds: 600,
      pace: 50,
      jobs: {
        tunnel: 9,
        dig: 9,
        slope: 9,
        stairs: 9,
        guard: 9,
        suckers: 9,
        balloon: 9,
        sneeze: 9,
      },
      shapes: [FLAT],
      plan: [],
      ...changes,
    },
    relaxed,
  );
}

export function steps(sim: Sim, n: number): void {
  for (let i = 0; i < n; i++) sim.step();
}

/** Steps until something is so, and says how many ticks it took. */
export function until(sim: Sim, done: () => boolean, limit = 3000): number {
  for (let n = 0; n <= limit; n++) {
    if (done()) return n;
    sim.step();
  }
  throw new Error(`not so after ${limit} ticks`);
}

export function give(sim: Sim, c: Grunion, job: Job | 'free'): void {
  sim.run({ t: sim.tick, do: 'job', id: c.id, job });
}

/** The first Grunion, once it is walking. */
export function walker(sim: Sim): Grunion {
  until(sim, () => sim.crowd[0]?.state === 'walk');
  return sim.crowd[0];
}

export function heard(sim: Sim, kind: string): number {
  return sim.events.filter((e) => e.kind === kind).length;
}
