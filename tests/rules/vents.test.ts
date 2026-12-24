import { describe, expect, test } from 'vitest';
import { crystal, soft } from '../../src/levels/shapes.ts';
import { LAND, TOSS_HIGH, type Level } from '../../src/sim/index.ts';
import { FLAT, GROUND, give, heard, until, walker, world } from './world.ts';

const VENT = { x: 200, y: GROUND };
const blow = (changes: Partial<Level> = {}) => world({ vents: [VENT], ...changes });

describe('a blowhole (SPEC 3.6)', () => {
  test('tosses a walker up, and a third as far forward', () => {
    const sim = blow();
    const c = walker(sim);
    until(sim, () => c.state === 'toss');
    expect([c.x, c.y]).toEqual([199, GROUND]);
    expect(heard(sim, 'toss')).toBe(1);
    until(sim, () => c.state === 'fall');
    expect([c.x, c.y]).toEqual([199 + TOSS_HIGH / 3, GROUND - TOSS_HIGH]);
    until(sim, () => c.state === 'walk');
    expect([c.x, c.y]).toEqual([223, GROUND]);
  });

  test('tosses the way they are walking', () => {
    const sim = blow({ spawn: { x: 300, y: GROUND, dir: -1 } });
    const c = walker(sim);
    until(sim, () => c.state === 'fall');
    expect(c.x).toBe(201 - TOSS_HIGH / 3);
  });

  test('gets them up onto a ledge', () => {
    const sim = blow({ shapes: [FLAT, soft(210, GROUND - 66, 100, 66)] });
    const c = walker(sim);
    until(sim, () => c.state === 'fall');
    until(sim, () => c.state === 'walk');
    expect(c.y).toBe(GROUND - 66);
  });

  test('is stopped by a ceiling', () => {
    const sim = blow({ shapes: [FLAT, soft(150, GROUND - 50, 200, 10)] });
    const c = walker(sim);
    until(sim, () => c.state === 'toss');
    until(sim, () => c.state === 'fall');
    expect(c.y).toBeGreaterThanOrEqual(GROUND - 40 + 14);
    until(sim, () => c.state === 'walk');
    expect([c.y, c.dir]).toEqual([GROUND, 1]);
  });

  test('is covered by planks', () => {
    const sim = blow({ count: 2, pace: 60 });
    const c = walker(sim);
    until(sim, () => c.x === 192);
    give(sim, c, 'stairs');
    until(sim, () => sim.crowd[1]?.x === 200);
    expect(sim.crowd[1].y).toBeLessThan(GROUND - 1);
    until(sim, () => sim.crowd[1].x === 210);
    expect(heard(sim, 'toss')).toBe(0);
  });

  test('is gone when the land it stands on is dug away, even under new planks', () => {
    // A pit only 1 deep, so they still walk within reach of where it was.
    const sim = blow({ count: 3, pace: 60, shapes: [FLAT, crystal(150, GROUND + 1, 100, 8)] });
    const c = walker(sim);
    until(sim, () => c.x === 195);
    give(sim, c, 'dig');
    until(sim, () => sim.crowd[1]?.x === 196);
    expect(sim.at(VENT.x, VENT.y)).toBe(LAND.empty);
    give(sim, sim.crowd[1], 'stairs');
    until(sim, () => sim.at(VENT.x, VENT.y) === LAND.plank);
    until(sim, () => sim.crowd[2]?.x === 210);
    expect(heard(sim, 'toss')).toBe(0);
  });

  test('leaves those with a tool in hand alone', () => {
    const sim = blow({ shapes: [FLAT, soft(190, GROUND - 40, 40, 40)] });
    const c = walker(sim);
    give(sim, c, 'tunnel');
    until(sim, () => c.state === 'tunnel' && c.x === 200);
    until(sim, () => c.x === 210);
    expect(heard(sim, 'toss')).toBe(0);
  });

  test('those it tosses can take only what works in the air', () => {
    const sim = blow();
    const c = walker(sim);
    until(sim, () => c.state === 'toss');
    expect([sim.can(c, 'dig'), sim.can(c, 'balloon')]).toEqual([false, true]);
  });
});
