import type { SimEvent } from '../sim/index.ts';
import { hiss, tone, type Note } from './notes.ts';

/** A sound for everything that can happen. */
export const EFFECTS: Readonly<Record<SimEvent['kind'], readonly Note[]>> = {
  spawn: [tone(420, 0, 0.14, 0.07, 'sine', 620)],
  job: [tone(660, 0, 0.1, 0.13, 'triangle'), tone(990, 0.06, 0.16, 0.11, 'triangle')],
  home: [784, 988, 1319].map((pitch, i) => tone(pitch, i * 0.07, 0.3, 0.09)),
  plank: [tone(210, 0, 0.07, 0.12, 'triangle', 150)],
  lastplanks: [tone(880, 0, 0.12, 0.13, 'triangle')],
  dig: [hiss(0, 0.09, 0.4, 900)],
  clink: [tone(1900, 0, 0.3, 0.09), tone(2530, 0, 0.25, 0.06)],
  sneeze: [],
  boom: [hiss(0, 0.5, 0.9, 700), tone(300, 0, 0.35, 0.16, 'triangle', 90)],
  // A rush of water, and a whoop as it lifts
  toss: [hiss(0, 0.45, 0.45, 1300), tone(260, 0.03, 0.4, 0.1, 'sine', 780)],
  bump: [tone(340, 0, 0.35, 0.13, 'triangle', 130)],
  bottom: [tone(520, 0, 0.5, 0.1, 'sine', 160)],
  urchin: [hiss(0, 0.3, 0.6, 1600)],
  crab: [0, 1, 2, 3, 4, 5].map((i) => tone(i % 2 ? 1250 : 1050, i * 0.06, 0.06, 0.09, 'triangle')),
};

export const WON: readonly Note[] = [523, 659, 587, 784, 1047].map((pitch, i) =>
  tone(pitch, i * 0.15, 0.5, 0.15, 'triangle'),
);
export const LOST: readonly Note[] = [440, 392, 349].map((pitch, i) =>
  tone(pitch, i * 0.15, 0.5, 0.15, 'triangle'),
);
