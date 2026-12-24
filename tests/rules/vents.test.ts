import { describe, expect, test } from 'vitest';
import { crystal, soft } from '../../src/levels/shapes.ts';
import { TOSS_HIGH, type Level } from '../../src/sim/index.ts';
import { FLAT, GROUND, give, heard, steps, until, walker, world } from './world.ts';

const VENT = { x: 200, y: GROUND };
const blow = (changes: Partial<Level> = {}) => world({ vents: [VENT], ...changes });

describe('a blowhole (SPEC 3.7)', () => {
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
    const sim = blow();
    const c = walker(sim);
    until(sim, () => c.x === 192);
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'shrug');
    until(sim, () => c.state === 'walk' && c.y === GROUND);
    expect(heard(sim, 'toss')).toBe(0);
  });

  test('is gone when the land it stands on is dug away', () => {
    const sim = blow({ count: 2, shapes: [FLAT, crystal(150, GROUND + 4, 100, 8)] });
    const c = walker(sim);
    until(sim, () => c.x === 195);
    give(sim, c, 'dig');
    until(sim, () => sim.crowd[1]?.x === 260);
    expect(heard(sim, 'toss')).toBe(0);
  });

  test('leaves those with a tool in hand alone, and they cannot take a ground job in the air', () => {
    const sim = blow();
    const c = walker(sim);
    until(sim, () => c.x === 198);
    give(sim, c, 'guard');
    steps(sim, 50);
    expect([c.state, c.x]).toEqual(['guard', 198]);
    give(sim, c, 'free');
    until(sim, () => c.state === 'toss');
    expect([sim.can(c, 'dig'), sim.can(c, 'balloon')]).toEqual([false, true]);
  });
});
