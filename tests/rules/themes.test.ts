import { describe, expect, test } from 'vitest';
import { LEVELS } from '../../src/levels/index.ts';
import type { Grunion } from '../../src/sim/index.ts';
import { THEMES } from '../../src/themes/index.ts';
import { THEME_IDS } from '../../src/themes/theme.ts';
import { NAMES, whatFor, type Tool } from '../../src/ui/jobs.ts';
import { figure, type Ctx } from '../../src/view/characters.ts';

/** Stands in for a canvas, and complains about anything that is not a number. */
function paper(): Ctx {
  const check = (args: unknown[]): void => {
    for (const a of args.flat())
      if (typeof a === 'number' && !Number.isFinite(a)) throw new Error('Drew somewhere that is not a place');
  };
  const pen = (...args: unknown[]) => {
    check(args);
    return { addColorStop: pen };
  };
  return new Proxy({}, { get: () => pen, set: () => true }) as Ctx;
}

describe.each(THEME_IDS.map((id) => THEMES[id]))('$id', (theme) => {
  const { words, animal } = theme;

  test('names every world and every level, each differently', () => {
    expect(new Set(words.worlds).size).toBe(5);
    expect(words.levels).toHaveLength(LEVELS.length);
    expect(new Set(words.levels.map(({ name }) => name)).size).toBe(LEVELS.length);
    // Longer names are cut off on a small phone.
    for (const { name, tip } of words.levels) {
      expect(name.length).toBeLessThanOrEqual(24);
      expect(tip.length).toBeLessThanOrEqual(112);
    }
  });

  test('speaks only of its own animal and its own things', () => {
    const all = JSON.stringify([words, (Object.keys(NAMES) as Tool[]).map((tool) => whatFor(tool, theme))]);
    for (const id of THEME_IDS) {
      if (id === theme.id) continue;
      expect(all).not.toContain(THEMES[id].words.one);
    }
    if (theme.id !== 'grunions')
      expect(all).not.toMatch(/\b(fish|crab|urchin|sea glass|tide|pool|shoal|reef)/i);
  });

  test('tells six of them apart, and draws them in every state', () => {
    expect(new Set(animal.colors).size).toBe(6);
    const states: Grunion['state'][] = [
      'walk',
      'fall',
      'toss',
      'climb',
      'tunnel',
      'dig',
      'slope',
      'stairs',
      'shrug',
      'guard',
      'lost',
    ];
    for (const state of states)
      for (const t of [0, 7, 100])
        figure(paper(), animal, {
          state,
          t,
          fin: animal.colors[0],
          floating: state === 'fall',
          sneeze: t % 2,
        });
  });

  test('draws its props and all five worlds', () => {
    for (const t of [0, 33]) {
      theme.home(paper(), t);
      for (const open of [0, 0.4, 1]) theme.entrance(paper(), t, open);
      theme.grabber(paper(), t, t > 0);
      theme.spike(paper(), 5, 5, 8, t);
      for (const high of [0, 3, 72]) theme.vent(paper(), t, high);
      for (const look of theme.looks) {
        look.paint(paper(), 640);
        look.far(paper(), 800, 200, 400, 100, t);
        for (const i of [0, 1, 2, 3, 4, 5])
          for (const draw of [look.skyline, look.tufts, look.hangs, look.strew]) draw?.(paper(), i);
      }
    }
  });
});

test.each(THEME_IDS)('every level has a scene of its own: %s', (id) => {
  const { scenes, looks } = THEMES[id];
  expect(scenes).toHaveLength(LEVELS.length);
  expect(new Set(scenes.map(({ landmark }) => landmark)).size).toBe(LEVELS.length);
  scenes.forEach(({ landmark, movers }, i) => {
    expect(movers.length).toBeGreaterThan(0);
    const [body, shade] = looks[LEVELS[i].world].hills[0];
    const tones = { body, shade, glow: '#ffffff' };
    // From standing still, for those who asked for less motion, to an hour in
    for (const t of [0, 45, 700, 108_000]) {
      landmark(paper(), tones, t);
      for (const mover of movers) mover(paper(), 800, 500, t, tones);
    }
  });
});

test('all fifteen worlds look different', () => {
  const looks = THEME_IDS.flatMap((id) => THEMES[id].looks);
  for (const part of [
    looks.map((l) => l.sky.join()),
    looks.map((l) => l.hills.join()),
    looks.map((l) => l.paint),
  ])
    expect(new Set<unknown>(part).size).toBe(15);
});
