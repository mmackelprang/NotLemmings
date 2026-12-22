import type { Level, Shape } from './sim.ts';

// Heights run down the screen: 0 is the top, 320 the bottom.
const soft = (...at: number[]): Shape => ({ kind: 'rect', at });
const oval = (...at: number[]): Shape => ({ kind: 'oval', at });
const crystal = (...at: number[]): Shape => ({ kind: 'rect', at, of: 'crystal' });
const cut = (...at: number[]): Shape => ({ kind: 'rect', at, of: 'cut' });

export const WORLDS = ['Moonlight Beach', 'Coral Caves', 'Sandcastle Bay'];

export const LEVELS: Level[] = [
  {
    name: 'The dune in the way', world: 0, tip: 'Tap Tunnel, then tap a Grunion. They will dig right through the dune.',
    width: 640, spawn: { x: 90, y: 180, dir: 1 }, pool: { x: 550, y: 240 },
    count: 10, goal: 5, seconds: 180, pace: 40, jobs: { tunnel: 5 },
    shapes: [soft(0, 240, 640, 80), oval(330, 212, 62, 74), oval(20, 235, 60, 14), oval(630, 240, 50, 16)],
    plan: [{ job: 'tunnel', x: 160, dir: 1 }],
  },
  {
    name: 'One step up', world: 0, tip: 'Tap Stairs, then a Grunion walking to the ledge. Start a little before it.',
    width: 640, spawn: { x: 80, y: 180, dir: 1 }, pool: { x: 560, y: 218 },
    count: 10, goal: 6, seconds: 180, pace: 40, jobs: { stairs: 5 },
    shapes: [soft(0, 240, 390, 80), soft(380, 218, 260, 102), oval(470, 222, 50, 10)],
    plan: [{ job: 'stairs', x: 334, dir: 1 }],
  },
  {
    name: 'Off the high dune', world: 0, tip: 'It is a long way down! Give everyone a balloon before the edge.',
    width: 640, spawn: { x: 50, y: 50, dir: 1 }, pool: { x: 540, y: 256 },
    count: 10, goal: 6, seconds: 180, pace: 20, jobs: { balloon: 10 },
    shapes: [soft(0, 92, 250, 228), soft(250, 256, 390, 64), oval(420, 258, 50, 10)],
    plan: [{ job: 'balloon', x: 120, dir: 1, times: 10 }],
  },
  {
    name: 'Boardwalk builders', world: 0, tip: 'A Guard holds everyone back while the boardwalk goes up. Let go when it is ready.',
    width: 640, spawn: { x: 60, y: 140, dir: 1 }, pool: { x: 570, y: 200 },
    count: 12, goal: 8, seconds: 240, pace: 35, jobs: { stairs: 4, guard: 2 },
    shapes: [soft(0, 200, 280, 120), soft(350, 200, 290, 120), oval(60, 202, 60, 8)],
    urchins: [[280, 285, 70, 35]],
    plan: [{ job: 'stairs', x: 272, dir: 1 }, { job: 'guard', x: 225, dir: 1 }, { job: 'stairs', shrug: true }, { job: 'free', wait: 230 }],
  },
  {
    name: 'Down through the reef', world: 1, tip: 'Dig goes straight down, but nobody can dig through shiny sea glass.',
    width: 640, spawn: { x: 120, y: 60, dir: 1 }, pool: { x: 60, y: 272 },
    count: 14, goal: 9, seconds: 240, pace: 40, jobs: { dig: 4 },
    shapes: [
      soft(60, 102, 420, 30), soft(60, 60, 18, 44), soft(462, 60, 18, 44), crystal(236, 124, 244, 8),
      soft(120, 184, 420, 30), soft(120, 146, 18, 40), soft(522, 146, 18, 40), crystal(120, 206, 236, 8),
      soft(0, 272, 640, 48),
    ],
    plan: [{ job: 'dig', x: 180, dir: 1 }, { job: 'dig', x: 420, y: [180, 188] }],
  },
  {
    name: 'Suckers for climbing', world: 1, tip: 'Suckers let a Grunion walk straight up a wall.',
    width: 640, spawn: { x: 80, y: 200, dir: 1 }, pool: { x: 560, y: 176 },
    count: 8, goal: 6, seconds: 210, pace: 25, jobs: { suckers: 8 },
    shapes: [soft(0, 262, 640, 58), soft(330, 176, 310, 144), oval(440, 180, 46, 12)],
    plan: [{ job: 'suckers', x: 150, dir: 1, times: 8 }],
  },
  {
    name: 'The hidden grotto', world: 1, tip: 'Slope digs downhill. Find a way past the sea glass to the grotto below.',
    width: 640, spawn: { x: 60, y: 60, dir: 1 }, pool: { x: 570, y: 282 },
    count: 15, goal: 10, seconds: 240, pace: 45, jobs: { slope: 3 },
    shapes: [soft(0, 112, 640, 208), cut(400, 232, 210, 50), { kind: 'oval', at: [505, 234, 104, 26], of: 'cut' }, crystal(170, 172, 86, 14)],
    plan: [{ job: 'slope', x: 200, dir: 1 }],
  },
  {
    name: 'Pepper in the air', world: 1, tip: 'Ah... ah... choo! A sneeze blows a hole, but the sneezer drifts off in a bubble.',
    width: 640, spawn: { x: 70, y: 180, dir: 1 }, pool: { x: 580, y: 240 },
    count: 14, goal: 9, best: 12, seconds: 240, pace: 45, jobs: { sneeze: 5 },
    shapes: [soft(0, 240, 640, 80), soft(300, 110, 14, 130), soft(450, 110, 14, 130), soft(300, 96, 164, 16)],
    plan: [{ job: 'sneeze', x: 226, dir: 1 }, { job: 'sneeze', x: 376, dir: 1 }],
  },
  {
    name: 'Mind the crab', world: 2, tip: 'A crab grabs whoever walks past. Build over the top.',
    width: 720, spawn: { x: 60, y: 190, dir: 1 }, pool: { x: 660, y: 250 },
    count: 15, goal: 10, seconds: 270, pace: 35, jobs: { stairs: 3, guard: 2, tunnel: 2 },
    shapes: [soft(0, 250, 720, 70), soft(470, 176, 50, 74)],
    crabs: [{ x: 318, y: 250 }],
    plan: [{ job: 'stairs', x: 262, dir: 1 }, { job: 'guard', x: 215, dir: 1 }, { job: 'stairs', shrug: true }, { job: 'tunnel', x: 420, dir: 1 }, { job: 'free' }],
  },
  {
    name: 'Three walls to the sea', world: 2, tip: 'Three jobs for three problems. The first one is getting down.',
    width: 800, spawn: { x: 760, y: 90, dir: -1 }, pool: { x: 50, y: 248 },
    count: 20, goal: 14, seconds: 300, pace: 45, jobs: { slope: 2, tunnel: 2, stairs: 3 },
    shapes: [soft(0, 272, 800, 48), soft(480, 142, 320, 140), soft(340, 170, 38, 102), soft(0, 248, 190, 72)],
    plan: [{ job: 'slope', x: 712, dir: -1 }, { job: 'tunnel', x: 430, dir: -1 }, { job: 'stairs', x: 240, dir: -1 }],
  },
  {
    name: 'The glass ledge', world: 2, tip: 'Find the safe place to drop down, then keep the crowd away from the crab.',
    width: 640, spawn: { x: 340, y: 40, dir: 1 }, pool: { x: 580, y: 236 },
    count: 20, goal: 14, best: 19, seconds: 300, pace: 45, jobs: { dig: 2, guard: 1, tunnel: 2, balloon: 2 },
    shapes: [
      soft(200, 78, 240, 22), soft(200, 34, 16, 46), soft(424, 34, 16, 46), crystal(232, 156, 50, 14),
      soft(0, 236, 640, 84), soft(420, 172, 40, 64),
    ],
    crabs: [{ x: 120, y: 236 }],
    plan: [{ job: 'dig', x: 258 }, { job: 'guard', x: 180, y: [230, 240], dir: -1 }, { job: 'tunnel', x: 380, y: [230, 240], dir: 1 }],
  },
  {
    name: 'The whole shoal', world: 2, tip: 'One brave climber can open the way for all the rest.',
    width: 960, spawn: { x: 60, y: 190, dir: 1 }, pool: { x: 890, y: 216 },
    count: 20, goal: 14, seconds: 420, pace: 40, jobs: { suckers: 2, slope: 2, stairs: 5, tunnel: 2, guard: 1 },
    shapes: [
      soft(0, 252, 960, 68), soft(300, 150, 400, 170), crystal(300, 230, 14, 90),
      soft(520, 108, 40, 44), soft(502, 88, 76, 22), soft(700, 216, 260, 104),
    ],
    plan: [
      { job: 'suckers', x: 120, dir: 1 }, { job: 'slope', x: 430, dir: -1, y: [148, 152] },
      { job: 'stairs', x: 226, dir: 1, y: [250, 254] }, { job: 'stairs', shrug: true }, { job: 'tunnel', x: 450, dir: 1, y: [148, 152] },
    ],
  },
];
