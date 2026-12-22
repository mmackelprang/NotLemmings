import { describe, expect, test } from 'vitest';
import { LEVELS } from '../../src/levels/index.ts';
import { Session } from '../../src/session/session.ts';
import { TICKS, type Sim } from '../../src/sim/index.ts';

const FRAME = 1 / 60;

function play(session: Session, until: (sim: Sim) => boolean): void {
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
