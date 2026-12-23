import { expect, test } from 'vitest';
import { LEVELS } from '../../src/levels/index.ts';
import { Session } from '../../src/session/session.ts';
import { GRUNIONS } from '../../src/themes/grunions.ts';
import { feet } from '../../src/view/characters.ts';

const FINS = GRUNIONS.animal.colors;

test('a foot on the ground stays where it is while the walker moves on', () => {
  let planted = 0;
  for (let t = 0; t < 48; t += 0.25) {
    // A walker moves one unit a tick, so its place on the beach is t.
    const now = feet({ state: 'walk', t, fin: FINS[0] });
    const next = feet({ state: 'walk', t: t + 0.25, fin: FINS[0] });
    expect(now.some((foot) => foot.y === 0)).toBe(true);
    now.forEach((foot, i) => {
      expect(foot.y).toBeLessThanOrEqual(0);
      if (foot.y !== 0 || next[i].y !== 0) return;
      planted++;
      expect(t + 0.25 + next[i].x).toBeCloseTo(t + foot.x, 5);
    });
  }
  expect(planted).toBeGreaterThan(150);
});

test('movement between ticks is even at 60 frames a second', () => {
  const session = new Session(LEVELS[0]);
  while (session.sim.crowd.at(0)?.state !== 'walk') session.advance(1 / 60);
  const places: number[] = [];
  for (let i = 0; i < 30; i++) {
    session.advance(1 / 60);
    places.push(session.sim.crowd[0].x + session.part);
  }
  places.slice(1).forEach((x, i) => {
    expect(x - places[i]).toBeCloseTo(0.5, 5);
  });
});
