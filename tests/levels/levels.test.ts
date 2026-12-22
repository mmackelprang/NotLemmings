import { describe, expect, test } from 'vitest';
import { LEVELS, WORLDS } from '../../src/levels/index.ts';
import { soft } from '../../src/levels/shapes.ts';
import { HEIGHT, stars, type Level } from '../../src/sim/index.ts';
import { problemsWith } from './check.ts';

test('twelve levels, four to a world, each with its own name', () => {
  expect(LEVELS.map((l) => l.world)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]);
  expect(WORLDS).toHaveLength(3);
  expect(new Set(LEVELS.map((l) => l.name)).size).toBe(12);
});

describe.each(LEVELS.map((level, i) => ({ title: `${i + 1}. ${level.name}`, level })))(
  '$title',
  ({ level }) => {
    test('can be won with three stars, plays out the same twice, and is not won by waiting', () => {
      expect(problemsWith(level)).toEqual([]);
    });

    test('makes sense as written', () => {
      expect(level.width).toBeGreaterThanOrEqual(640);
      expect(level.goal).toBeLessThanOrEqual(level.best ?? level.count);
      expect(level.best ?? level.count).toBeLessThanOrEqual(level.count);
      for (const { x, y } of [level.spawn, level.pool, ...(level.crabs ?? [])]) {
        expect(x > 0 && x < level.width && y > 0 && y < HEIGHT).toBe(true);
      }
    });
  },
);

describe('the level check notices a level that', () => {
  const [dune] = LEVELS;
  const cases: [string, Partial<Level>, RegExp][] = [
    ['cannot be won', { shapes: [...dune.shapes, soft(500, 0, 10, 240)] }, /saves only 0/],
    ['has a solution that never starts', { plan: [{ job: 'tunnel', x: 5000 }] }, /last step/],
    ['has a solution it has no jobs for', { jobs: { dig: 5 } }, /last step/],
    ['runs out of time', { seconds: 10 }, /saves only/],
    ['loses someone on the way', { crabs: [{ x: 450, y: 240 }] }, /saves only/],
    ['wins itself', { shapes: [soft(0, 240, 640, 80)] }, /doing nothing saves 10/],
  ];
  test.each(cases)('%s', (_, change, problem) => {
    expect(problemsWith({ ...dune, ...change }).join('\n')).toMatch(problem);
  });
});

test('stars', () => {
  const level = { ...LEVELS[0], goal: 5, count: 10 };
  expect([0, 4, 5, 7, 8, 9, 10].map((home) => stars(level, home))).toEqual([0, 0, 1, 1, 2, 2, 3]);
  expect([9, 10, 11, 12, 14].map((home) => stars({ ...level, goal: 9, count: 14, best: 12 }, home))).toEqual([
    1, 1, 2, 3, 3,
  ]);
});
