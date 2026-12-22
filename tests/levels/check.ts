import { isDeepStrictEqual } from 'node:util';
import { Planner, Sim, stars, type Command, type Level } from '../../src/sim/index.ts';

/** Plays a level to its end, asking before every tick what to do. */
function play(level: Level, next: (sim: Sim) => Command | undefined): Sim {
  const sim = new Sim(level);
  while (!sim.over) {
    for (let c = next(sim); c; c = next(sim)) sim.run(c);
    sim.step();
  }
  return sim;
}

/** Everything that stops a level from being fair, or nothing. */
export function problemsWith(level: Level): string[] {
  const problems: string[] = [];
  const planner = new Planner(level.plan);
  const log: Command[] = [];
  let asked = -1;
  const solved = play(level, (sim) => {
    if (asked === sim.tick) return undefined;
    asked = sim.tick;
    const c = planner.next(sim);
    if (c) log.push(c);
    return c;
  });
  if (!planner.finished) problems.push('the worked solution never gets to its last step');
  if (stars(level, solved.home) !== 3) problems.push(`the worked solution saves only ${solved.home}`);

  let i = 0;
  const again = play(level, (sim) => (i < log.length && log[i].t === sim.tick ? log[i++] : undefined));
  for (const part of ['tick', 'home', 'crowd', 'edits', 'land'] as const) {
    if (!isDeepStrictEqual(again[part], solved[part])) problems.push(`a replay has a different ${part}`);
  }

  const idle = play(level, () => undefined);
  if (idle.home >= level.goal) problems.push(`doing nothing saves ${idle.home}`);
  return problems;
}
