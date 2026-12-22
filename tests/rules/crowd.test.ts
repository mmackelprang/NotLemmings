import { describe, expect, test } from 'vitest';
import { crystal, soft } from '../../src/levels/shapes.ts';
import { HEIGHT } from '../../src/sim/index.ts';
import { FLAT, GROUND, give, heard, steps, until, walker, world } from './world.ts';

describe('arriving (SPEC 3.3)', () => {
  test('the first Grunion appears at tick 45, facing the way the level says', () => {
    const sim = world({ spawn: { x: 100, y: GROUND, dir: -1 } });
    steps(sim, 44);
    expect(sim.spawned).toBe(0);
    sim.step();
    expect(sim.spawned).toBe(1);
    expect(sim.crowd[0].dir).toBe(-1);
  });

  test.each([
    [1, 91],
    [40, 58],
    [50, 50],
    [99, 8],
  ])('at pace %i the next one follows in %i ticks', (pace, gap) => {
    const sim = world({ pace, count: 3 });
    until(sim, () => sim.spawned === 1);
    expect(until(sim, () => sim.spawned === 2)).toBe(gap);
    expect(until(sim, () => sim.spawned === 3)).toBe(gap);
  });

  test('pace stays between the starting value and 99', () => {
    const sim = world({ pace: 40 });
    sim.run({ t: 0, do: 'pace', value: 200 });
    expect(sim.pace).toBe(99);
    sim.run({ t: 0, do: 'pace', value: 60 });
    expect(sim.pace).toBe(60);
    sim.run({ t: 0, do: 'pace', value: 10 });
    expect(sim.pace).toBe(40);
  });

  test('raising the pace early does not hurry the first arrival', () => {
    const sim = world();
    sim.run({ t: 0, do: 'pace', value: 99 });
    expect(until(sim, () => sim.spawned === 1)).toBe(45);
  });

  test('raising the pace shortens a wait already under way', () => {
    const sim = world({ pace: 1, count: 2 });
    until(sim, () => sim.spawned === 1);
    sim.run({ t: sim.tick, do: 'pace', value: 99 });
    expect(until(sim, () => sim.spawned === 2)).toBe(8);
  });
});

describe('walking (SPEC 3.3)', () => {
  test('one unit a tick', () => {
    const sim = world();
    const c = walker(sim);
    const x = c.x;
    steps(sim, 50);
    expect(c.x).toBe(x + 50);
  });

  test.each([
    ['up', GROUND - 5],
    ['down', GROUND + 5],
  ])('a step of 5 units %s does not stop it', (_, y) => {
    const sim = world({ shapes: [soft(0, GROUND, 150, 120), soft(150, y, 490, HEIGHT - y)] });
    const c = walker(sim);
    const ticks = 160 - c.x;
    steps(sim, ticks);
    expect(c).toMatchObject({ x: 160, y, dir: 1, state: 'walk' });
  });

  test('a wall of 6 units turns it around', () => {
    const sim = world({ shapes: [FLAT, soft(150, GROUND - 6, 20, 6)] });
    const c = walker(sim);
    until(sim, () => c.dir === -1);
    expect(c).toMatchObject({ x: 149, y: GROUND, state: 'walk' });
  });

  test('a drop of 6 units is a fall, at 3 units a tick', () => {
    const sim = world({ shapes: [soft(0, GROUND, 150, 120), soft(150, GROUND + 60, 490, 60)] });
    const c = walker(sim);
    until(sim, () => c.state === 'fall');
    const y = c.y;
    steps(sim, 5);
    expect(c.y).toBe(y + 15);

    const shallow = world({ shapes: [soft(0, GROUND, 150, 120), soft(150, GROUND + 6, 490, 60)] });
    const d = walker(shallow);
    until(shallow, () => d.state === 'fall');
    expect(d.x).toBe(150);
  });

  test('something overhead does not block the way', () => {
    const sim = world({ shapes: [FLAT, soft(150, GROUND - 12, 40, 6)] });
    const c = walker(sim);
    until(sim, () => c.x === 200);
    expect(c.dir).toBe(1);
  });

  test('the sides of the world are walls that cannot be dug or climbed', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'suckers');
    give(sim, c, 'tunnel');
    until(sim, () => c.dir === -1);
    expect(c).toMatchObject({ x: 639, state: 'walk' });
  });
});

describe('falling (SPEC 3.3)', () => {
  const drop = (height: number) =>
    world({ spawn: { x: 100, y: 200 - height, dir: 1 }, shapes: [soft(0, 200, 640, 120)] });

  test('90 units is safe', () => {
    const sim = drop(90);
    until(sim, () => sim.crowd[0]?.state === 'walk');
    expect(sim.gone).toBe(0);
  });

  test('91 units is not, and the loss comes on landing', () => {
    const sim = drop(91);
    until(sim, () => sim.gone === 1);
    expect(sim.crowd[0]).toMatchObject({ state: 'lost', lost: 'bump', y: 200 });
    expect(heard(sim, 'bump')).toBe(1);
  });

  test('a balloon slows it to 1 unit a tick after 12 units, and any height is safe', () => {
    const sim = drop(180);
    until(sim, () => sim.spawned === 1);
    const c = sim.crowd[0];
    give(sim, c, 'balloon');
    until(sim, () => c.fallen >= 12);
    expect(c.fallen).toBe(12);
    steps(sim, 20);
    expect(c.fallen).toBe(32);
    until(sim, () => c.state === 'walk');
    expect(sim.gone).toBe(0);
  });
});

describe('hazards (SPEC 3.5)', () => {
  test('falling out of the bottom loses it', () => {
    const sim = world({ shapes: [soft(0, GROUND, 150, 120)] });
    const c = walker(sim);
    until(sim, () => sim.gone === 1);
    expect(c.lost).toBe('bottom');
  });

  test('urchins lose everyone who drops in', () => {
    const sim = world({
      count: 3,
      shapes: [soft(0, GROUND, 150, 120)],
      urchins: [[150, 280, 100, 40]],
    });
    until(sim, () => sim.over);
    expect(sim.crowd.map((c) => c.lost)).toEqual(['urchin', 'urchin', 'urchin']);
  });

  test('a crab grabs one Grunion 5 units away, then is busy for 90 ticks', () => {
    const sim = world({ count: 20, pace: 99, crabs: [{ x: 200, y: GROUND }] });
    until(sim, () => sim.gone === 1);
    expect(sim.crowd[0]).toMatchObject({ lost: 'crab', x: 195 });
    // At this pace someone comes into reach every 8 ticks and stays for 11, so the next is taken at once.
    expect(until(sim, () => sim.gone === 2)).toBe(90);
    // Those who came past in between got by.
    expect(sim.crowd.filter((c) => c.x > 205).length).toBeGreaterThan(5);
  });

  test.each([
    [8, 1],
    [9, 0],
  ])('a crab %i units up or down grabs %i', (away, gone) => {
    for (const y of [GROUND - away, GROUND + away]) {
      const sim = world({ crabs: [{ x: 200, y }] });
      const c = walker(sim);
      until(sim, () => c.x === 210 || sim.gone === 1);
      expect(sim.gone).toBe(gone);
    }
  });
});

describe('the pool and the end (SPEC 3.6)', () => {
  test('safe within 4 units across', () => {
    const sim = world({ pool: { x: 200, y: GROUND } });
    until(sim, () => sim.home === 1);
    expect(sim.crowd[0]).toMatchObject({ x: 196, state: 'home' });
    expect(sim.over).toBe(true);
  });

  test.each([
    [6, 1],
    [7, 0],
  ])('a pool %i units up or down takes %i', (away, home) => {
    for (const y of [GROUND - away, GROUND + away]) {
      const sim = world({ pool: { x: 200, y } });
      const c = walker(sim);
      until(sim, () => c.x === 210 || sim.home === 1);
      expect(sim.home).toBe(home);
    }
  });

  test('a guard beside the pool counts only once it is let go', () => {
    const sim = world({ pool: { x: 200, y: GROUND } });
    const c = walker(sim);
    until(sim, () => c.x === 195);
    give(sim, c, 'guard');
    c.x = 197;
    steps(sim, 30);
    expect(sim.home).toBe(0);
    give(sim, c, 'free');
    sim.step();
    expect(sim.home).toBe(1);
  });

  test('time running out ends it, and those still walking are not saved', () => {
    const sim = world({ seconds: 5 });
    expect(until(sim, () => sim.over)).toBe(150);
    expect([sim.home, sim.out]).toEqual([0, 1]);
    const before = structuredClone(sim.crowd);
    sim.step();
    expect(sim.tick).toBe(150);
    expect(sim.crowd).toEqual(before);
  });

  test('without a time limit it goes on', () => {
    const sim = world({ seconds: 5 }, true);
    steps(sim, 400);
    expect(sim.over).toBe(false);
  });

  test('it does not end while more are still to come', () => {
    const sim = world({ count: 2, pace: 1, pool: { x: 110, y: GROUND } });
    until(sim, () => sim.home === 1);
    expect(sim.over).toBe(false);
    until(sim, () => sim.home === 2);
    expect(sim.over).toBe(true);
  });

  test('giving up makes everyone sneeze 4 ticks apart and stops arrivals', () => {
    const sim = world({ count: 10, pace: 90, shapes: [soft(0, GROUND, 640, 120)] });
    until(sim, () => sim.spawned === 4);
    sim.run({ t: sim.tick, do: 'wake' });
    const lostAt: number[] = [];
    until(sim, () => {
      while (lostAt.length < sim.gone) lostAt.push(sim.tick);
      return sim.over;
    });
    lostAt.push(...Array<number>(sim.gone - lostAt.length).fill(sim.tick));
    expect(sim.spawned).toBe(4);
    expect(lostAt.map((t) => t - lostAt[0])).toEqual([0, 4, 8, 12]);
  });
});

describe('giving up', () => {
  test('the first sneeze comes after 30 ticks, and asking again changes nothing', () => {
    const sim = world({ count: 3 });
    until(sim, () => sim.spawned === 3);
    sim.run({ t: sim.tick, do: 'wake' });
    steps(sim, 10);
    sim.run({ t: sim.tick, do: 'wake' });
    expect(until(sim, () => sim.gone === 1)).toBe(20);
    expect(until(sim, () => sim.over)).toBe(8);
  });

  test('a sneeze already on its way keeps its own time', () => {
    const sim = world({ count: 2 });
    until(sim, () => sim.spawned === 2);
    give(sim, sim.crowd[0], 'sneeze');
    steps(sim, 60);
    sim.run({ t: sim.tick, do: 'wake' });
    expect(until(sim, () => sim.gone === 1)).toBe(15);
    expect(until(sim, () => sim.gone === 2)).toBe(15);
  });
});

describe('order within a tick (ARCHITECTURE 3)', () => {
  test('a new arrival already falls on the tick it appears', () => {
    const sim = world({ spawn: { x: 100, y: 150, dir: 1 } });
    until(sim, () => sim.spawned === 1);
    expect(sim.crowd[0].y).toBe(153);
  });

  test('the pool comes before the crab', () => {
    const sim = world({ pool: { x: 200, y: GROUND }, crabs: [{ x: 201, y: GROUND }] });
    until(sim, () => sim.over);
    expect(sim.home).toBe(1);
  });

  test('time still counts for those who are home or lost', () => {
    const sim = world({ count: 2, pace: 1, pool: { x: 110, y: GROUND } });
    until(sim, () => sim.home === 1);
    steps(sim, 10);
    expect(sim.crowd[0].t).toBe(10);
  });
});

test('sea glass is ground like any other', () => {
  const sim = world({ shapes: [crystal(0, GROUND, 640, 20)] });
  const c = walker(sim);
  steps(sim, 20);
  expect(c.y).toBe(GROUND);
});
