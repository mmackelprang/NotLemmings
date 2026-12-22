import { describe, expect, test } from 'vitest';
import { LEVELS } from '../../src/levels/index.ts';
import { Session } from '../../src/session/session.ts';
import { TICKS, type Job, type Level, type SimState, stars } from '../../src/sim/index.ts';

const FRAME = 1 / 60;

function play(session: Session, until: (sim: SimState) => boolean): void {
  for (let i = 0; i < 100_000; i++) {
    if (until(session.sim)) return;
    session.advance(FRAME);
  }
  throw new Error('never happened');
}

/** Everything that says how a game stands. */
function state({ sim }: Session): unknown {
  const { tick, pace, home, gone, over, waking, left, crowd, edits, crabRest } = sim;
  return structuredClone({
    tick,
    pace,
    home,
    gone,
    over,
    waking,
    left,
    crowd,
    edits,
    crabRest,
    land: sim.land,
  });
}

/** Level 1 as its worked solution plays it, up to a tick. */
function solving(toTick: number): Session {
  const session = new Session(LEVELS[0]);
  play(session, (sim) => sim.crowd.some((c) => c.x === 160 && c.state === 'walk'));
  expect(session.give(0, 'tunnel')).toBe(true);
  play(session, (sim) => sim.tick >= toTick || sim.over);
  return session;
}

describe('the clock', () => {
  test('30 ticks a second, whatever the frame rate', () => {
    for (const rate of [30, 60, 144]) {
      const session = new Session(LEVELS[0]);
      for (let i = 0; i < rate * 4; i++) session.advance(1 / rate);
      expect(Math.abs(session.sim.tick - 4 * TICKS)).toBeLessThanOrEqual(1);
    }
  });

  test('fast is 4 times as quick', () => {
    const session = new Session(LEVELS[0]);
    session.fast = true;
    for (let i = 0; i < 60; i++) session.advance(FRAME);
    expect(Math.abs(session.sim.tick - 4 * TICKS)).toBeLessThanOrEqual(1);
  });

  test('nothing moves while paused, but jobs can be given', () => {
    const session = solving(200);
    session.paused = true;
    const { tick } = session.sim;
    for (let i = 0; i < 60; i++) session.advance(FRAME);
    expect(session.sim.tick).toBe(tick);
    expect(session.give(1, 'tunnel')).toBe(true);
    expect(session.sim.crowd[1].eager).toBe(true);
  });

  test('a long stall does not make the game race ahead', () => {
    const session = new Session(LEVELS[0]);
    session.advance(60);
    expect(session.sim.tick).toBe(3);
  });
});

describe('the command log', () => {
  test('keeps only what changed something', () => {
    const session = solving(200);
    expect(session.give(99, 'tunnel')).toBe(false);
    expect(session.give(-1, 'tunnel')).toBe(false);
    expect(session.give(1, 'dig')).toBe(false);
    session.changePace(-10);
    session.changePace(10);
    expect(session.log.map((c) => c.do)).toEqual(['job', 'pace']);
  });

  test('giving up twice counts once, and starts a paused game', () => {
    const session = solving(300);
    session.paused = true;
    session.giveUp();
    session.giveUp();
    expect(session.log.filter((c) => c.do === 'wake')).toHaveLength(1);
    expect(session.paused).toBe(false);
  });

  test('nothing is taken once the level is over', () => {
    const session = solving(Infinity);
    expect(session.sim.home).toBe(10);
    session.changePace(10);
    session.giveUp();
    expect(session.log).toHaveLength(1);
  });
});

describe('undo', () => {
  test('goes back 5 seconds, to exactly how things stood', () => {
    const session = solving(500);
    const then = state(session);
    play(session, (sim) => sim.tick === 550);
    session.give(3, 'tunnel');
    session.changePace(20);
    play(session, (sim) => sim.tick === 650);
    session.undo(5);
    expect(state(session)).toEqual(then);
    expect(session.log).toHaveLength(1);
  });

  test('playing on after an undo matches the run that was never undone', () => {
    const whole = solving(Infinity);
    const undone = solving(600);
    undone.undo(5);
    play(undone, (sim) => sim.over);
    expect(state(undone)).toEqual(state(whole));
  });

  test('gives the job back when it goes past the moment it was given', () => {
    const session = solving(0);
    expect(session.sim.left.tunnel).toBe(4);
    session.undo(5);
    expect(session.sim.left.tunnel).toBe(5);
    expect(session.log).toEqual([]);
  });

  test('takes back a command given at the very tick it goes to', () => {
    const session = solving(300);
    session.give(1, 'tunnel');
    play(session, (sim) => sim.tick === 330);
    session.undo(1);
    expect(session.sim.tick).toBe(300);
    expect(session.log).toHaveLength(1);
    expect(session.sim.left.tunnel).toBe(4);
  });

  test('keeps the game free of a time limit', () => {
    const session = new Session(LEVELS[0], { relaxed: true });
    play(session, (sim) => sim.tick === 300);
    session.undo(5);
    expect(session.sim.relaxed).toBe(true);
  });

  test('comes back exactly from any mess', () => {
    // Every job, some land of each kind, and commands thick and fast, chosen by a fixed recipe.
    const level: Level = {
      ...LEVELS[0],
      jobs: { tunnel: 9, dig: 9, slope: 9, stairs: 9, guard: 9, suckers: 9, balloon: 9, sneeze: 9 },
      count: 20,
      pace: 60,
      crabs: [{ x: 500, y: 240 }],
      shapes: [...LEVELS[0].shapes, { kind: 'rect', of: 'crystal', at: [200, 270, 60, 10] }],
    };
    const jobs = [...(Object.keys(level.jobs) as Job[]), 'free'] as const;
    for (let seed = 1; seed <= 12; seed++) {
      let n = seed;
      const pick = (below: number): number => {
        n = (n * 48271) % 2147483647;
        return n % below;
      };
      const session = new Session(level);
      const past = new Map<number, unknown>();
      while (session.sim.tick < 900 && !session.over) {
        if (session.sim.tick % 50 === 0) past.set(session.sim.tick, state(session));
        if (session.sim.tick % 20 === 0) {
          for (let i = 0; i < 4; i++) session.give(pick(20), jobs[pick(jobs.length)]);
          if (pick(4) === 0) session.changePace(pick(41) - 20);
        }
        session.advance(1 / TICKS);
      }
      const end = session.sim.tick;
      expect(session.log.length).toBeGreaterThan(20);
      expect(new Set(session.log.map((c) => c.t)).size).toBeLessThan(session.log.length);
      for (const [tick, then] of [...past].reverse()) {
        if (tick === end || tick % 200 !== 0) continue;
        session.undo((session.sim.tick - tick) / TICKS);
        expect(state(session)).toEqual(then);
      }
    }
  });

  test('stops at the start', () => {
    const session = new Session(LEVELS[0]);
    play(session, (sim) => sim.tick === 60);
    session.undo(5);
    expect(session.sim.tick).toBe(0);
    expect(session.sim.crowd).toEqual([]);
  });

  test('brings a finished level back to life', () => {
    const session = solving(400);
    session.giveUp();
    play(session, (sim) => sim.over);
    session.undo(10);
    expect(session.over).toBe(false);
    expect(session.sim.waking).toBe(false);
  });

  test('sounds and sparks from the replay are not repeated', () => {
    const session = solving(600);
    session.undo(5);
    expect(session.takeEvents()).toEqual([]);
  });

  test('takes a small fraction of real time, even at the end of a level', () => {
    const session = solving(Infinity);
    const before = performance.now();
    session.undo(1);
    // The limit on a phone is 150 ms (ARCHITECTURE D3).
    expect(performance.now() - before).toBeLessThan(150);
  });
});

test('events are handed over once', () => {
  const session = solving(100);
  expect(session.takeEvents().map((e) => e.kind)).toContain('spawn');
  expect(session.takeEvents()).toEqual([]);
});

describe('show me', () => {
  test.each(LEVELS.map((level) => [level.name, level] as const))('plays %s to its end', (_, level) => {
    const session = new Session(level, { relaxed: true, show: true });
    session.fast = true;
    const most = (level.seconds * TICKS) / 4;
    for (let i = 0; i < most && !session.over; i++) session.advance(1 / TICKS);
    expect(session.over).toBe(true);
    expect(stars(level, session.sim.home)).toBe(3);
    // It does not stand about once everyone who can get home has.
    expect(session.sim.tick).toBeLessThan(110 * TICKS);
  });

  test('takes no orders', () => {
    const session = new Session(LEVELS[0], { show: true });
    play(session, (sim) => sim.crowd.at(0)?.state === 'walk');
    expect(session.give(0, 'tunnel')).toBe(false);
    session.changePace(10);
    session.giveUp();
    const { tick } = session.sim;
    session.undo(5);
    expect(session.sim.tick).toBe(tick);
    expect(session.log).toEqual([]);
  });
});
