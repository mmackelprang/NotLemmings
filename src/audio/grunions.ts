// Music for the grunions: a music box over a running bass, with light drums. All written for this game
// and for nothing else.
import { hiss, tone } from './notes.ts';
import type { Band, ThreeTunes } from './tunes.ts';

const BAND: Band = {
  bass: [0, 0, 7, 0, 4, 0, 7, 4],
  broken: [0, 2, 4, 7, 4, 2],
  // A pure tone with a bright, quick overtone.
  lead: (pitch) => [tone(pitch, 0, 0.6, 0.12), tone(pitch * 4, 0, 0.15, 0.016)],
  // A soft thump on the beat, a brush on every second one, and a tick between.
  drums: (k) => {
    if (k % 2 === 1) return [hiss(0, 0.03, 0.1, 7500)];
    const thump = tone(140, 0, 0.12, 0.13, 'sine', 50);
    return k % 4 === 2 ? [thump, hiss(0, 0.1, 0.16, 1900)] : [thump];
  },
};

const _ = null;

export const GRUNION_TUNES: ThreeTunes = [
  {
    band: BAND,
    beat: 0.42,
    root: 262,
    scale: [0, 2, 3, 5, 7, 8, 10],
    chords: [0, 5, 3, 4, 0, 2, 3, 4, 5, 6, 0, 0, 3, 6, 2, 4],
    // prettier-ignore
    melody: [
      2, _, 4, 8, _, 6, _, _,  7, _, 5, 2, _, 3, _, _,
      3, _, 5, 8, _, 7, 5, _,  6, _, 4, 1, _, 4, _, _,
      2, _, 4, 9, _, 7, _, _,  6, _, 4, 6, _, 4, _, _,
      5, _, 3, 7, 5, _, 3, _,  4, _, 1, _, 0, _, _, _,
      7, _, 7, 9, _, 7, 5, _,  8, _, 6, 8, _, 10, _, _,
      9, _, 7, 4, _, 8, _, 4,  2, _, 4, _, 7, _, _, _,
      5, _, 5, 7, _, 5, 3, _,  6, _, 8, 6, _, 3, _, _,
      4, _, 6, 9, _, 6, 4, _,  8, _, 6, _, 4, _, 1, _,
    ],
  },
  {
    band: BAND,
    beat: 0.4,
    root: 294,
    scale: [0, 2, 3, 5, 7, 9, 10],
    chords: [0, 3, 0, 6, 5, 3, 6, 0, 5, 6, 0, 3, 5, 2, 6, 4],
    // prettier-ignore
    melody: [
      0, 4, _, 2, 4, _, 7, _,  5, _, 3, 5, _, 7, _, _,
      8, 7, _, 4, 2, _, 4, _,  3, _, 1, 3, _, 6, _, _,
      5, 9, _, 7, 5, _, 4, _,  3, _, 5, 7, _, 5, 3, _,
      6, _, 5, 3, _, 1, _, _,  2, _, 0, _, _, 4, _, _,
      9, _, 7, 5, _, 7, 9, _,  8, _, _, 6, 8, _, 10, _,
      11, _, 9, 7, _, 9, _, _, 7, _, 5, _, 3, 5, _, _,
      7, 9, _, 7, 5, _, 7, _,  6, _, 4, 6, _, 9, _, _,
      8, _, 6, 3, _, 6, 8, _,  4, _, 6, _, 8, _, _, _,
    ],
  },
  {
    band: BAND,
    beat: 0.38,
    root: 247,
    scale: [0, 2, 4, 6, 7, 9, 11],
    chords: [0, 1, 0, 4, 5, 1, 4, 0, 4, 1, 2, 5, 4, 1, 5, 4],
    // prettier-ignore
    melody: [
      7, _, 4, 2, _, 4, 5, _,  8, _, 5, 3, _, 1, _, _,
      2, 4, _, 7, 9, _, 7, _,  6, _, 4, _, 1, 4, _, _,
      5, _, 7, 9, _, 11, _, 9, 8, _, 5, 8, _, 3, _, _,
      4, 6, _, 8, 6, _, 4, _,  2, _, 4, _, 7, _, _, _,
      8, _, 6, 8, _, 11, _, 8, 10, _, 8, 5, _, 8, _, _,
      9, _, 11, 9, _, 6, _, 4, 7, _, 9, _, 5, 7, _, _,
      6, 8, _, 11, 8, _, 6, _, 5, _, 8, _, 10, _, 8, _,
      9, _, 7, 5, _, 9, 5, _,  8, _, 6, _, 4, _, 1, _,
    ],
  },
];
