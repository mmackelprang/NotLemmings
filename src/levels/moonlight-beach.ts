import type { Level } from '../sim/index.ts';
import { soft, softOval } from './shapes.ts';

export const MOONLIGHT_BEACH: readonly Level[] = [
  {
    name: 'The dune in the way',
    world: 0,
    tip: 'Tap Tunnel, then tap a Grunion. They will dig right through the dune.',
    width: 640,
    spawn: { x: 90, y: 180, dir: 1 },
    pool: { x: 550, y: 240 },
    count: 10,
    goal: 5,
    seconds: 180,
    pace: 40,
    jobs: { tunnel: 5 },
    shapes: [
      soft(0, 240, 640, 80),
      softOval(330, 212, 62, 74),
      softOval(20, 235, 60, 14),
      softOval(630, 240, 50, 16),
    ],
    plan: [{ job: 'tunnel', x: 160, dir: 1 }],
  },
];
