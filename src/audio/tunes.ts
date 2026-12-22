// Three moonlit music-box tunes, one for each world. All written for this game and for nothing else.
import { tone, type Note } from './notes.ts';

interface Tune {
  /** Seconds in a beat. */
  beat: number;
  /** The lowest note of the scale, in hertz. */
  root: number;
  /** Semitones above the root. */
  scale: readonly number[];
  /** Steps of the scale, one for each half beat. A null is a rest. */
  melody: readonly (number | null)[];
  /** A chord for every four beats, as the scale step it is built on. */
  chords: readonly number[];
}

const _ = null;

/** Indexed by `Level.world`. */
export const TUNES: readonly Tune[] = [
  {
    beat: 0.62,
    root: 262,
    scale: [0, 2, 4, 5, 7, 9, 11],
    chords: [0, 5, 3, 4, 0, 2, 3, 4],
    // prettier-ignore
    melody: [
      2, _, 4, 8, _, 6, _, _,  7, _, 5, 2, _, 3, _, _,
      3, _, 5, 8, _, 7, 5, _,  6, _, 4, 1, _, 4, _, _,
      2, _, 4, 9, _, 7, _, _,  6, _, 4, 6, _, 4, _, _,
      5, _, 3, 7, 5, _, 3, _,  4, _, 1, _, 0, _, _, _,
    ],
  },
  {
    beat: 0.5,
    root: 294,
    scale: [0, 2, 3, 5, 7, 9, 10],
    chords: [0, 3, 0, 6, 5, 3, 6, 0],
    // prettier-ignore
    melody: [
      0, 4, _, 2, 4, _, 7, _,  5, _, 3, 5, _, 7, _, _,
      8, 7, _, 4, 2, _, 4, _,  3, _, 1, 3, _, 6, _, _,
      5, 9, _, 7, 5, _, 4, _,  3, _, 5, 7, _, 5, 3, _,
      6, _, 5, 3, _, 1, _, _,  2, _, 0, _, _, 4, _, _,
    ],
  },
  {
    beat: 0.44,
    root: 247,
    scale: [0, 2, 4, 6, 7, 9, 11],
    chords: [0, 1, 0, 4, 5, 1, 4, 0],
    // prettier-ignore
    melody: [
      7, _, 4, 2, _, 4, 5, _,  8, _, 5, 3, _, 1, _, _,
      2, 4, _, 7, 9, _, 7, _,  6, _, 4, _, 1, 4, _, _,
      5, _, 7, 9, _, 11, _, 9, 8, _, 5, 8, _, 3, _, _,
      4, 6, _, 8, 6, _, 4, _,  2, _, 4, _, 7, _, _, _,
    ],
  },
];

/** Half beats before a tune comes round again. */
export const ROUND = 64;

function pitch({ scale, root }: Tune, step: number): number {
  return root * 2 ** ((scale[step % 7] + 12 * Math.floor(step / 7)) / 12);
}

/** What to play on one half beat, counted from the start of the tune. */
export function tuneNotes(tune: Tune, halfBeat: number): Note[] {
  const k = halfBeat % ROUND;
  const step = tune.melody[k];
  const chord = tune.chords[Math.floor(k / 8)];
  const notes: Note[] = [];
  if (step !== null) {
    // Like a music box: a pure tone with a bright, quick overtone.
    const high = pitch(tune, step + 7);
    notes.push(tone(high, 0, 1.3, 0.12), tone(high * 4, 0, 0.25, 0.018));
  }
  if (k % 8 === 0) notes.push(tone(pitch(tune, chord) / 2, 0, 1.8, 0.13, 'triangle'));
  if (k % 8 === 4)
    for (const up of [2, 4]) notes.push(tone(pitch(tune, chord + up), 0, 0.9, 0.035, 'triangle'));
  return notes;
}
