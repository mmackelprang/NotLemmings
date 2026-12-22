import { describe, expect, test } from 'vitest';
import { crystal, soft } from '../../src/levels/shapes.ts';
import { LAND, type Edit, type Job, type Sim } from '../../src/sim/index.ts';
import { FLAT, GROUND, give, heard, steps, until, walker, world } from './world.ts';

const JOBS: Job[] = ['tunnel', 'dig', 'slope', 'stairs', 'guard', 'suckers', 'balloon', 'sneeze'];

/** How many empty cells there are in a column. */
function gap(sim: Sim, x: number, from: number, to: number): number {
  let n = 0;
  for (let y = from; y < to; y++) if (sim.at(x, y) === LAND.empty) n++;
  return n;
}

describe('giving jobs (SPEC 3.4)', () => {
  test.each(JOBS)('%s is spent when it is given, and not when it is refused', (job) => {
    const sim = world({ jobs: { [job]: 1 } });
    const c = walker(sim);
    give(sim, c, job);
    expect(sim.left[job]).toBe(0);
    expect(heard(sim, 'job')).toBe(1);
    give(sim, c, job);
    expect(sim.left[job]).toBe(0);
    expect(heard(sim, 'job')).toBe(1);
  });

  test('only Suckers, Balloon and Sneeze can be given in mid-air', () => {
    const sim = world({ spawn: { x: 100, y: 120, dir: 1 } });
    until(sim, () => sim.spawned === 1);
    const c = sim.crowd[0];
    expect(c.state).toBe('fall');
    expect(JOBS.filter((job) => sim.can(c, job))).toEqual(['suckers', 'balloon', 'sneeze']);
  });

  test('Suckers and Balloon go together with a ground job', () => {
    const sim = world();
    const c = walker(sim);
    for (const job of ['suckers', 'balloon', 'stairs'] as const) give(sim, c, job);
    expect(c).toMatchObject({ suckers: true, balloon: true, state: 'stairs' });
  });

  test('nobody who is home or lost can take a job, and unknown ids are ignored', () => {
    const sim = world({ count: 2, pool: { x: 110, y: GROUND } });
    until(sim, () => sim.home === 1);
    expect(JOBS.some((job) => sim.can(sim.crowd[0], job))).toBe(false);
    sim.run({ t: sim.tick, do: 'job', id: 99, job: 'dig' });
    expect(sim.left.dig).toBe(9);
  });
});

describe('Tunnel', () => {
  const walled = (...more: Parameters<typeof soft>[]) =>
    world({ shapes: [FLAT, soft(150, 100, 60, 100), ...more.map((at) => soft(...at))] });

  test('given early, it keeps walking and starts at the next wall', () => {
    const sim = walled();
    const c = walker(sim);
    give(sim, c, 'tunnel');
    expect(c).toMatchObject({ state: 'walk', eager: true });
    until(sim, () => c.state === 'tunnel');
    expect(c).toMatchObject({ x: 149, eager: false });
  });

  test('digs 1 unit every 2 ticks and leaves a passage 16 high', () => {
    const sim = walled();
    const c = walker(sim);
    give(sim, c, 'tunnel');
    until(sim, () => c.state === 'tunnel');
    steps(sim, 40);
    expect(c.x).toBe(149 + 20);
    expect(gap(sim, 160, 100, GROUND)).toBe(16);
    until(sim, () => c.state === 'walk');
    expect(gap(sim, 180, 100, GROUND)).toBe(16);
    until(sim, () => c.x > 215);
    expect(c.y).toBe(GROUND);
  });

  test('does not start on a wall with sea glass just behind it', () => {
    const sim = world({ shapes: [FLAT, soft(150, 100, 5, 100), crystal(155, 100, 10, 100)] });
    const c = walker(sim);
    give(sim, c, 'tunnel');
    until(sim, () => c.dir === -1);
    expect(sim.edits).toEqual([]);
    expect(c.eager).toBe(true);
  });

  test('can be heard', () => {
    const sim = walled();
    give(sim, walker(sim), 'tunnel');
    until(sim, () => heard(sim, 'dig') >= 3);
  });

  test('clinks on sea glass and goes back to walking', () => {
    const sim = world({ shapes: [FLAT, soft(150, 100, 60, 100), crystal(180, 100, 10, 100)] });
    const c = walker(sim);
    give(sim, c, 'tunnel');
    until(sim, () => heard(sim, 'clink') === 1);
    expect(c.state).toBe('walk');
    until(sim, () => c.dir === -1);
    expect(sim.at(180, GROUND - 5)).toBe(LAND.crystal);
  });

  test('digs through planks', () => {
    const sim = walled();
    for (let y = 100; y < GROUND; y++) for (let x = 150; x < 210; x++) sim.land[y * 640 + x] = LAND.plank;
    const c = walker(sim);
    give(sim, c, 'tunnel');
    until(sim, () => c.x > 215);
  });
});

describe('Dig', () => {
  test('goes down 1 unit every 2 ticks, 15 wide, and breaks through', () => {
    const sim = world({ shapes: [soft(0, GROUND, 640, 30), soft(0, 290, 640, 30)] });
    const c = walker(sim);
    give(sim, c, 'dig');
    const x = c.x;
    steps(sim, 40);
    expect(c).toMatchObject({ x, y: GROUND + 20 });
    let wide = 0;
    for (let i = x - 20; i <= x + 20; i++) if (sim.at(i, GROUND + 5) === LAND.empty) wide++;
    expect(wide).toBe(15);
    until(sim, () => c.state === 'fall');
    until(sim, () => c.state === 'walk');
    expect(c.y).toBe(290);
  });

  test('clinks on sea glass', () => {
    const sim = world({ shapes: [FLAT, crystal(0, GROUND + 10, 640, 10)] });
    const c = walker(sim);
    give(sim, c, 'dig');
    until(sim, () => heard(sim, 'clink') === 1);
    expect(c).toMatchObject({ y: GROUND + 10, state: 'walk' });
  });
});

test.each([-6, 6])('Dig notices sea glass %i units to the side', (dx) => {
  const sim = world();
  const c = walker(sim);
  sim.land[(GROUND + 10) * 640 + c.x + dx] = LAND.crystal;
  give(sim, c, 'dig');
  until(sim, () => heard(sim, 'clink') === 1);
  expect(c.y).toBe(GROUND + 10);
});

describe('Slope', () => {
  test('goes 2 across for each 1 down, 1 across every 2 ticks', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'slope');
    const x = c.x;
    steps(sim, 80);
    expect(c).toMatchObject({ x: x + 40, y: GROUND + 20, state: 'slope' });
  });

  test('breaks through', () => {
    const sim = world({ shapes: [soft(0, GROUND, 640, 30), soft(0, 290, 640, 30)] });
    const c = walker(sim);
    give(sim, c, 'slope');
    until(sim, () => c.y === 290 && c.state === 'walk');
    expect(sim.gone).toBe(0);
  });

  test('clinks on sea glass', () => {
    const sim = world({ shapes: [FLAT, crystal(0, GROUND + 20, 640, 10)] });
    const c = walker(sim);
    give(sim, c, 'slope');
    until(sim, () => heard(sim, 'clink') === 1);
    expect(c.state).toBe('walk');
  });
});

describe('Stairs', () => {
  test('lays 12 planks, one every 14 ticks, 48 across and 24 up', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'stairs');
    const x = c.x;
    steps(sim, 13);
    expect(sim.edits).toHaveLength(0);
    sim.step();
    expect(sim.edits).toHaveLength(1);
    expect(until(sim, () => c.state === 'shrug')).toBe(11 * 14);
    expect(c).toMatchObject({ x: x + 48, y: GROUND - 24 });

    const planks = sim.edits as Extract<Edit, { kind: 'plank' }>[];
    expect(planks).toHaveLength(12);
    expect(planks.every(({ w, h }) => w === 8 && h === 2)).toBe(true);
    planks.slice(1).forEach((plank, i) => {
      expect([plank.x - planks[i].x, plank.y - planks[i].y]).toEqual([4, -2]);
    });
    expect(planks.map(({ n }) => n)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  test('only the last two planks sound the warning', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'shrug');
    expect([heard(sim, 'plank'), heard(sim, 'lastplanks')]).toEqual([10, 2]);
  });

  test('shrugs for 40 ticks, and can be told to carry on', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'shrug');
    steps(sim, 40);
    expect(c.state).toBe('shrug');
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'shrug');
    expect(sim.edits).toHaveLength(24);
    expect(until(sim, () => c.state === 'walk')).toBe(41);
  });

  test('falls when the ground goes, even while shrugging', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'shrug');
    sim.land.fill(LAND.empty, 0, GROUND * 640);
    sim.step();
    expect(c.state).toBe('fall');
  });

  test('others can walk up them, in either direction', () => {
    for (const dir of [1, -1] as const) {
      const sim = world({ count: 2, pace: 1, spawn: { x: 300, y: GROUND, dir } });
      const c = walker(sim);
      give(sim, c, 'stairs');
      until(sim, () => sim.crowd[1]?.y === GROUND - 24);
      expect(sim.crowd[1].dir).toBe(dir);
    }
  });

  test('stops early at a wall, still facing it', () => {
    const sim = world({ shapes: [FLAT, soft(130, GROUND - 14, 100, 14)] });
    const c = walker(sim);
    until(sim, () => c.x === 115);
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'walk');
    expect(sim.edits.length).toBeLessThan(12);
    expect(c.dir).toBe(1);
  });

  test('wherever they start, no gap is left before the wall', () => {
    for (const dir of [1, -1] as const) {
      for (let start = 0; start < 12; start++) {
        // A ledge 22 high, which a full flight just reaches or stops early at.
        const ledge = dir > 0 ? soft(400, GROUND - 22, 240, 22) : soft(0, GROUND - 22, 240, 22);
        const sim = world({
          shapes: [FLAT, ledge],
          count: 4,
          pace: 1,
          spawn: { x: 320, y: GROUND, dir },
        });
        const c = walker(sim);
        const from = dir > 0 ? 348 + start : 291 - start;
        until(sim, () => c.x === from);
        give(sim, c, 'stairs');
        // The fourth comes along after the stairs are finished.
        const next = () => sim.crowd.at(3);
        until(sim, () => next() !== undefined && Math.abs((next()?.x ?? 0) - 320) > 100);
        expect([dir, start, next()?.y]).toEqual([dir, start, GROUND - 22]);
      }
    }
  });

  test('turns around under a low ceiling', () => {
    const sim = world({ shapes: [FLAT, soft(0, GROUND - 30, 640, 10)] });
    const c = walker(sim);
    give(sim, c, 'stairs');
    until(sim, () => c.state === 'walk');
    expect(sim.edits.length).toBeLessThan(12);
    expect(c.dir).toBe(-1);
  });

  test('a plank past the edge of the world does not wrap round to the other side', () => {
    const sim = world({ spawn: { x: 630, y: GROUND, dir: 1 } });
    const c = walker(sim);
    give(sim, c, 'stairs');
    until(sim, () => c.state !== 'stairs');
    for (let y = 0; y < GROUND; y++) expect(sim.at(0, y)).toBe(LAND.empty);
  });
});

describe('Guard', () => {
  test('turns walkers around on both sides, and can be let go for nothing', () => {
    const sim = world({ count: 2, pace: 50 });
    const c = walker(sim);
    until(sim, () => c.x === 200);
    give(sim, c, 'guard');
    until(sim, () => sim.crowd[1]?.dir === -1);
    const other = sim.crowd[1];
    expect(200 - other.x).toBe(10);
    // Round by the left wall and back again.
    until(sim, () => other.dir === 1);
    until(sim, () => other.dir === -1);
    expect(c).toMatchObject({ x: 200, state: 'guard' });
    const left = { ...sim.left };
    give(sim, c, 'free');
    expect(c.state).toBe('walk');
    expect(sim.left).toEqual(left);
  });

  test('does not stop one who is walking away', () => {
    const sim = world({ count: 2, pace: 99 });
    const c = walker(sim);
    until(sim, () => sim.crowd[1]?.state === 'walk');
    give(sim, sim.crowd[1], 'guard');
    const x = c.x;
    steps(sim, 20);
    expect(c.x).toBe(x + 20);
  });

  test('cannot take Suckers or a Balloon', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'guard');
    expect([sim.can(c, 'suckers'), sim.can(c, 'balloon')]).toEqual([false, false]);
  });

  test.each([
    [14, -1],
    [15, 1],
  ])('one standing %i units higher leaves a walker facing %i', (up, dir) => {
    const sim = world({ count: 2, pace: 1 });
    const c = walker(sim);
    until(sim, () => c.x === 200);
    give(sim, c, 'guard');
    for (let x = 190; x < 210; x++) sim.land[(GROUND - up) * 640 + x] = LAND.soft;
    c.y = GROUND - up;
    until(sim, () => sim.crowd[1]?.x === 190);
    sim.step();
    expect(sim.crowd[1].dir).toBe(dir);
  });

  test('falls when the ground goes', () => {
    const sim = world({ count: 2, pace: 99, shapes: [soft(0, GROUND, 640, 20), soft(0, 280, 640, 40)] });
    const c = walker(sim);
    give(sim, c, 'guard');
    until(sim, () => sim.crowd[1]?.state === 'walk');
    give(sim, sim.crowd[1], 'dig');
    until(sim, () => c.state === 'fall');
  });

  test('can still be told to sneeze, and guards until it does', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'guard');
    give(sim, c, 'sneeze');
    steps(sim, 74);
    expect(c.state).toBe('guard');
    sim.step();
    expect(c.lost).toBe('sneeze');
  });
});

describe('Suckers', () => {
  const wall = soft(150, 120, 100, 80);

  test('climbs 1 unit every 2 ticks, over the top, for good', () => {
    const sim = world({ shapes: [FLAT, wall] });
    const c = walker(sim);
    give(sim, c, 'suckers');
    until(sim, () => c.state === 'climb');
    steps(sim, 40);
    expect(c.y).toBe(GROUND - 20);
    until(sim, () => c.state === 'walk');
    expect(c).toMatchObject({ y: 120, dir: 1, suckers: true });
  });

  test('climbs sea glass too', () => {
    const sim = world({ shapes: [FLAT, crystal(150, 120, 100, 80)] });
    const c = walker(sim);
    give(sim, c, 'suckers');
    until(sim, () => c.y === 120);
  });

  test.each([
    [14, 'fall'],
    [15, 'climb'],
  ])('an overhang %i units above its feet leaves it to %s', (above, state) => {
    const sim = world({ shapes: [FLAT, wall] });
    const c = walker(sim);
    give(sim, c, 'suckers');
    until(sim, () => c.state === 'climb' && c.t % 2 === 1);
    sim.land[(c.y - above) * 640 + c.x] = LAND.soft;
    sim.step();
    expect(c.state).toBe(state);
  });

  test('an overhang knocks it off, facing the other way', () => {
    const sim = world({ shapes: [FLAT, wall, soft(120, 120, 30, 10)] });
    const c = walker(sim);
    give(sim, c, 'suckers');
    until(sim, () => c.state === 'climb');
    until(sim, () => c.state === 'fall');
    expect(c).toMatchObject({ dir: -1, suckers: true });
  });
});

describe('Sneeze', () => {
  test('after 75 ticks blows a round hole of radius 20, and the sneezer is lost', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'sneeze');
    steps(sim, 74);
    expect([sim.gone, c.state]).toEqual([0, 'walk']);
    sim.step();
    expect(c).toMatchObject({ state: 'lost', lost: 'sneeze' });
    expect(sim.gone).toBe(1);
    expect(heard(sim, 'boom')).toBe(1);
    expect(sim.edits).toEqual([{ kind: 'hole', x: c.x + 0.5, y: GROUND - 6, r: 20 }]);
    expect(gap(sim, c.x, GROUND, 320)).toBe(14);
  });

  test('keeps doing its other job until then', () => {
    const sim = world();
    const c = walker(sim);
    give(sim, c, 'stairs');
    give(sim, c, 'sneeze');
    steps(sim, 74);
    expect(sim.edits).toHaveLength(5);
  });

  test('leaves sea glass alone', () => {
    const sim = world({ shapes: [crystal(0, GROUND, 640, 20)] });
    const land = sim.land.slice();
    const c = walker(sim);
    give(sim, c, 'sneeze');
    until(sim, () => sim.over);
    expect(sim.land).toEqual(land);
  });
});

test('replaying the edits gives exactly the same land', () => {
  const sim = world({
    count: 5,
    pace: 60,
    shapes: [FLAT, soft(260, 120, 60, 80), crystal(290, 220, 40, 10)],
  });
  const start = sim.land.slice();
  until(sim, () => sim.crowd[4]?.state === 'walk');
  (['tunnel', 'stairs', 'slope', 'dig', 'sneeze'] as const).forEach((job, i) => {
    give(sim, sim.crowd[i], job);
  });
  steps(sim, 400);
  expect(new Set(sim.edits.map((e) => e.kind))).toEqual(new Set(['hole', 'slot', 'plank']));
  for (const e of sim.edits) {
    for (let y = 0; y < 320; y++) {
      for (let x = 0; x < 640; x++) {
        const i = y * 640 + x;
        if (e.kind === 'hole') {
          if ((x + 0.5 - e.x) ** 2 + (y + 0.5 - e.y) ** 2 <= e.r ** 2 && start[i] !== LAND.crystal)
            start[i] = 0;
        } else if (x >= e.x && x < e.x + e.w && y >= e.y && y < e.y + e.h) {
          if (e.kind === 'slot' && start[i] !== LAND.crystal) start[i] = 0;
          if (e.kind === 'plank' && start[i] === LAND.empty) start[i] = LAND.plank;
        }
      }
    }
  }
  expect(sim.land).toEqual(start);
});
