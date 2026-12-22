import { expect, test } from 'vitest';
import { crystal, cut, cutOval, soft, softOval } from '../../src/levels/shapes.ts';
import { HEIGHT, LAND, Sim, type Level, type Shape } from '../../src/sim/index.ts';

function land(...shapes: Shape[]): Sim {
  const level: Level = {
    name: 'Test',
    world: 0,
    tip: '',
    width: 640,
    spawn: { x: 0, y: 0, dir: 1 },
    pool: { x: 0, y: 0 },
    count: 1,
    goal: 1,
    seconds: 1,
    pace: 1,
    jobs: {},
    shapes,
    plan: [],
  };
  return new Sim(level);
}

test('a rectangle fills exactly its own cells', () => {
  const sim = land(soft(10, 20, 3, 2));
  expect(sim.land.filter((cell) => cell === LAND.soft)).toHaveLength(6);
  expect([sim.at(10, 20), sim.at(12, 21)]).toEqual([LAND.soft, LAND.soft]);
  expect([sim.at(9, 20), sim.at(13, 20), sim.at(10, 19), sim.at(10, 22)]).toEqual([0, 0, 0, 0]);
});

test('an oval is centred on its first two numbers', () => {
  const sim = land(softOval(100, 100, 20, 10));
  expect([sim.at(80, 100), sim.at(119, 100), sim.at(100, 90), sim.at(100, 109)]).toEqual([1, 1, 1, 1]);
  expect([sim.at(79, 100), sim.at(120, 100), sim.at(100, 89), sim.at(100, 110)]).toEqual([0, 0, 0, 0]);
});

test('a polygon fills its inside', () => {
  const sim = land({ kind: 'poly', of: 'soft', at: [100, 100, 200, 100, 100, 200] });
  expect([sim.at(105, 105), sim.at(140, 140)]).toEqual([LAND.soft, LAND.soft]);
  expect([sim.at(160, 160), sim.at(99, 105)]).toEqual([LAND.empty, LAND.empty]);
});

test('later shapes paint over earlier ones, and a cut removes land', () => {
  const sim = land(soft(0, 0, 100, 100), crystal(20, 20, 20, 20), cut(30, 20, 10, 20), cutOval(80, 80, 5, 5));
  expect([sim.at(10, 10), sim.at(25, 25), sim.at(35, 25), sim.at(80, 80)]).toEqual([
    LAND.soft,
    LAND.crystal,
    LAND.empty,
    LAND.empty,
  ]);
});

test('the sides of the world are sea glass, and the top and bottom are open', () => {
  const sim = land(soft(0, 0, 640, HEIGHT));
  expect([sim.at(-1, 50), sim.at(640, 50)]).toEqual([LAND.crystal, LAND.crystal]);
  expect([sim.at(50, -1), sim.at(50, HEIGHT)]).toEqual([LAND.empty, LAND.empty]);
});
