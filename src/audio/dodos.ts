// Music for the dodos: wooden bars and shakers, with a skip in the beat. All written for this game and
// for nothing else.
import { hiss, tone } from './notes.ts';
import type { Band, ThreeTunes } from './tunes.ts';

const BAND: Band = {
  bass: [0, 7, 4, 0, 7, 4, 0, 4],
  broken: [0, 4, 2, 7],
  // A short, round knock, like a mallet on wood.
  lead: (pitch) => [tone(pitch, 0, 0.32, 0.15), tone(pitch * 3, 0, 0.06, 0.03)],
  // Three, three and two: thumps that skip, over a shaker that never stops.
  drums: (k) => {
    const thump = k === 0 || k === 3 || k === 6;
    const shaker = hiss(0, 0.05, k % 2 ? 0.07 : 0.12, 5200);
    return thump ? [shaker, tone(150, 0, 0.13, 0.13, 'sine', 60)] : [shaker];
  },
};

const _ = null;

export const DODO_TUNES: ThreeTunes = [
  {
    band: BAND,
    beat: 0.42,
    root: 233,
    scale: [0, 2, 4, 5, 7, 9, 11],
    chords: [0, 3, 5, 4, 0, 1, 3, 4, 5, 2, 3, 0, 1, 3, 4, 4],
    // prettier-ignore
    melody: [
      4, _, _, 2, _, 4, 7, _,  3, _, _, 5, _, 7, 5, _,
      9, _, 8, 7, _, 5, 7, _,  6, _, _, 4, _, 1, _, _,
      4, _, 3, 2, _, 7, 9, _,  8, _, _, 10, _, 8, 5, _,
      7, _, 5, 4, _, 3, 5, _,  4, _, _, 8, _, 6, 5, _,
      9, _, 9, 12, _, 9, 7, _,  11, _, 10, 9, _, 6, 9, _,
      10, _, 10, 7, _, 5, 7, _,  9, _, 8, 7, _, 4, _, _,
      5, _, 8, 5, _, 3, 1, _,  3, _, 7, 5, _, 7, 10, _,
      8, _, 7, 6, _, 8, 11, _,  6, _, 4, 6, _, 8, 5, _,
    ],
  },
  {
    band: BAND,
    beat: 0.4,
    root: 220,
    scale: [0, 2, 3, 5, 7, 8, 10],
    chords: [0, 6, 5, 2, 3, 0, 6, 4, 2, 6, 3, 5, 3, 5, 6, 6],
    // prettier-ignore
    melody: [
      7, _, _, 4, 7, _, 9, _,  8, _, 7, 6, 3, _, 6, _,
      7, _, 9, _, 5, _, 4, 2,  4, _, _, 6, 4, _, 3, _,
      5, _, 4, 3, 7, _, 5, _,  4, _, 2, _, 4, _, 5, 7,
      6, _, 7, 8, 10, _, 8, _,  8, _, 6, _, _, 4, _, _,
      9, _, 10, 11, 9, _, 6, _,  10, _, 9, 8, 6, _, _, 8,
      7, _, _, 10, 7, _, 5, _,  9, _, 7, _, _, 5, _, _,
      3, _, 5, 7, _, 5, 10, _,  9, _, 8, 7, 5, _, 7, _,
      8, _, 10, 8, _, 6, 3, _,  6, _, 5, 6, 8, _, 3, _,
    ],
  },
  {
    band: BAND,
    beat: 0.37,
    root: 208,
    scale: [0, 1, 3, 5, 7, 8, 10],
    chords: [0, 1, 0, 6, 5, 1, 6, 0, 3, 5, 1, 0, 3, 6, 1, 1],
    // prettier-ignore
    melody: [
      7, 7, _, 4, _, 7, 9, _,  8, 8, _, 5, _, 3, 5, _,
      4, _, 7, 4, _, 3, 2, 4,  6, _, 3, 6, _, 8, _, _,
      9, 9, _, 7, _, 5, 7, _,  10, _, 8, 5, _, 8, 10, _,
      8, _, 6, _, 10, 9, 8, _,  7, _, _, 4, _, 2, 4, _,
      7, 7, _, 10, _, 11, 12, _,  12, _, 9, _, 7, 8, 9, _,
      8, _, 10, 12, _, 10, 8, _,  9, _, 7, 9, _, 11, 9, _,
      5, _, 7, 10, _, 7, 5, _,  8, _, 10, 13, _, 11, 10, _,
      12, _, 11, 10, _, 5, 8, _,  10, _, 8, _, 5, 4, 3, _,
    ],
  },
];
