// Music for the meerkats: a thumb piano and hand drums, at a scamper. All written for this game and for
// nothing else.
import { hiss, tone } from './notes.ts';
import type { Band, ThreeTunes } from './tunes.ts';

const BAND: Band = {
  bass: [0, 0, 4, 7, 0, 4, 7, 4],
  broken: [0, 4, 7, 4, 2, 4],
  // A plucked metal tongue: it rings, with a buzz that is gone at once.
  lead: (pitch) => [tone(pitch, 0, 0.45, 0.1, 'triangle'), tone(pitch * 2.7, 0, 0.08, 0.03)],
  // A low hand drum on the beat, a higher one that gallops in between, and a slap on two and four.
  drums: (k) => {
    if (k % 2 === 1) return [tone(330, 0, 0.07, 0.07, 'sine', 220)];
    const low = tone(130, 0, 0.16, 0.13, 'sine', 65);
    return k % 4 === 2 ? [low, hiss(0, 0.06, 0.16, 2600)] : [low];
  },
};

const _ = null;

export const MEERKAT_TUNES: ThreeTunes = [
  {
    band: BAND,
    beat: 0.41,
    root: 277,
    scale: [0, 2, 4, 5, 7, 9, 10],
    chords: [0, 6, 3, 0, 5, 6, 3, 4, 0, 3, 1, 6, 5, 3, 6, 6],
    // prettier-ignore
    melody: [
      2, 4, _, 7, _, 4, 2, _,  3, 6, _, 8, _, 7, 6, _,
      7, 5, _, 3, _, 5, 7, _,  4, _, 3, 2, 0, _, _, _,
      5, 7, _, 9, _, 7, 5, _,  10, 6, _, 8, _, 10, 8, _,
      7, _, 10, _, 7, 5, 4, 3,  4, _, 6, _, 8, _, 7, _,
      9, 11, _, 9, _, 8, 7, _,  10, 7, _, 5, _, 7, 10, _,
      10, _, 9, 8, 5, _, 8, _,  6, _, 8, _, 3, _, _, _,
      7, 9, _, 12, _, 9, 7, _,  10, 12, _, 10, _, 7, 5, _,
      8, 6, _, 10, _, 9, 8, _,  8, _, 6, 8, _, 3, _, _,
    ],
  },
  {
    band: BAND,
    beat: 0.39,
    root: 233,
    scale: [0, 2, 3, 5, 7, 9, 10],
    chords: [0, 0, 3, 6, 2, 3, 4, 0, 6, 2, 3, 1, 4, 6, 3, 4],
    // prettier-ignore
    melody: [
      0, _, 4, _, 2, 4, 7, _,  9, _, 8, 7, 4, _, 7, _,
      10, _, 7, _, 5, 7, 3, _,  6, _, 8, 6, _, 3, 5, 4,
      6, _, 9, _, 11, 9, 6, _,  7, _, 5, 10, _, 9, 7, _,
      8, _, 11, _, 8, 6, 4, _,  7, _, 4, 3, 2, _, 4, 6,
      8, _, 10, _, 13, 10, 8, _,  9, 10, 11, _, 9, _, 8, _,
      12, _, 10, _, 7, 10, 12, _,  10, _, 8, 5, _, 8, 9, 10,
      11, _, 8, _, 6, 4, 8, _,  3, _, 6, 8, 10, _, 9, 8,
      7, _, 10, _, 5, 7, 3, _,  8, 7, 6, _, 4, _, 1, _,
    ],
  },
  {
    band: BAND,
    beat: 0.36,
    root: 247,
    scale: [0, 2, 3, 5, 7, 8, 10],
    chords: [0, 5, 6, 3, 0, 2, 6, 4, 5, 3, 0, 6, 5, 2, 6, 4],
    // prettier-ignore
    melody: [
      4, _, 7, 9, _, 7, _, 4,  5, _, 7, _, 9, 8, 7, _,
      8, _, 6, 10, _, 8, _, 6,  7, _, 5, 4, 3, _, 5, _,
      9, _, 7, 11, _, 9, _, 7,  6, _, 9, _, 11, 10, 9, _,
      10, _, 8, 6, _, 3, _, 6,  4, _, 8, 7, 6, _, _, _,
      12, _, 9, 7, _, 9, _, 12,  10, _, 12, _, 7, 8, 10, _,
      11, _, 7, 9, _, 4, _, 7,  8, _, 10, 9, 8, _, 6, _,
      7, _, 9, 5, _, 7, _, 9,  11, _, 9, _, 6, 5, 4, _,
      8, _, 13, 10, _, 8, _, 6,  4, _, 6, _, 8, _, 6, 5,
    ],
  },
];
