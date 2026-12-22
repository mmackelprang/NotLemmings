import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.ts';
import { Planner, Sim, stars, type Command } from '../src/sim.ts';

for (const level of LEVELS) {
  test(level.name, () => {
    // The worked solution reaches the goal inside the time limit.
    const sim = new Sim(level);
    const plan = new Planner();
    const log: Command[] = [];
    while (!sim.over) {
      const cmd = plan.next(sim);
      if (cmd) { log.push(cmd); sim.run(cmd); }
      sim.step();
    }
    console.log(`${level.name}: ${sim.home}/${level.count} (goal ${level.goal}), step ${plan.stepIndex}/${level.plan.length}, ${Math.round(sim.tick / 30)}s of ${level.seconds}s`);
    assert.equal(plan.stepIndex, level.plan.length, 'every step of the plan is used');
    assert.equal(stars(sim), 3, 'three stars are possible');

    // Replaying the same commands plays out the same way (rewind depends on this).
    const again = new Sim(level);
    let i = 0;
    while (!again.over) {
      while (log[i]?.t === again.tick) again.run(log[i++]);
      again.step();
    }
    assert.equal(again.tick, sim.tick);
    assert.deepEqual(again.crowd, sim.crowd);
    assert.deepEqual(again.land, sim.land);

    // Doing nothing does not win.
    const idle = new Sim(level);
    while (!idle.over) idle.step();
    assert.ok(idle.home < level.goal, `idle play saves ${idle.home}`);
  });
}
