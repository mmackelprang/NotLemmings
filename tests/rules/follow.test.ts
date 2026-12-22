import { beforeEach, expect, test } from 'vitest';
import { LEVELS } from '../../src/levels/index.ts';
import type { Grunion, SimState, State } from '../../src/sim/index.ts';
import { Camera } from '../../src/view/camera.ts';
import { Follow } from '../../src/view/follow.ts';

// Level 1 on an upright phone: 339 of its 640 units fit, and the pool is at 550.
let camera: Camera;
let follow: Follow;
beforeEach(() => {
  camera = new Camera(640);
  camera.resize(390, 600);
  camera.lookAt(0);
  follow = new Follow();
});

const crowd = (...who: [x: number, state?: State][]): Grunion[] =>
  who.map(([x, state = 'walk'], id) => ({ id, x, state }) as Grunion);

/** Lets time go by with a crowd that stays as it is. */
function watch(seconds: number, who: Grunion[]): void {
  const home = who.filter((c) => c.state === 'home').length;
  const sim = { crowd: who, home, level: LEVELS[0] } as unknown as SimState;
  for (let i = 0; i < seconds * 30; i++) follow.update(camera, sim, 1 / 30);
}

const sees = (x: number): boolean => x > camera.left && x < camera.left + camera.seen;

test('the first fish stays in view, and small steps do not move it', () => {
  watch(3, crowd([200], [50]));
  expect(camera.left).toBe(0);
  watch(3, crowd([420], [50]));
  expect(sees(420)).toBe(true);
});

test('guards and those already gone do not lead', () => {
  watch(3, crowd([600, 'guard'], [610, 'lost'], [100]));
  expect(camera.left).toBe(0);
});

test('stays with the pool while others arrive, even if the next in line is far behind', () => {
  watch(3, crowd([550, 'home'], [60], [500]));
  expect(sees(550)).toBe(true);
  watch(5, crowd([550, 'home'], [60], [550, 'home']));
  expect(sees(60)).toBe(true);
});

test('a player who moves the view keeps it until they rest and someone gets home', () => {
  follow.letGo();
  watch(20, crowd([600]));
  expect(camera.left).toBe(0);

  follow.letGo();
  watch(3, crowd([500]));
  watch(3, crowd([550, 'home'], [500]));
  expect(camera.left).toBe(0);
  watch(4, crowd([550, 'home'], [500]));
  watch(3, crowd([550, 'home'], [550, 'home'], [500]));
  expect(sees(550)).toBe(true);
});

test('the view goes with whoever is given a job, and then back to the front', () => {
  follow.letGo();
  follow.gave(1, false);
  watch(3, crowd([20], [420], [30]));
  expect(sees(420)).toBe(true);
  watch(3, crowd([20], [420, 'lost'], [30]));
  expect(sees(20)).toBe(true);
});

test('for a job that everyone needs, it stays for the next one', () => {
  follow.gave(0, true);
  watch(5, crowd([600], [50]));
  expect(camera.left).toBe(0);
  follow.reset();
  watch(3, crowd([600], [50]));
  expect(sees(600)).toBe(true);
});

test('shows the pool once everyone is home, and rests sooner at a faster speed', () => {
  watch(2, crowd([550, 'home'], [550, 'home']));
  expect(sees(550)).toBe(true);

  camera.lookAt(0);
  follow.letGo();
  const sim = (home: number) => ({ crowd: crowd([500]), home, level: LEVELS[0] }) as unknown as SimState;
  for (let i = 0; i < 60; i++) follow.update(camera, sim(2), 1 / 30, 4);
  for (let i = 0; i < 60; i++) follow.update(camera, sim(3), 1 / 30, 4);
  expect(sees(550)).toBe(true);
});
