// Three brisk tunes, one for each world: a music box over a running bass, quick broken chords and light
// drums. All written for this game and for nothing else.
import { hiss, tone, type Note } from './notes.ts';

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

/** Half beats before a tune comes round again. */
export const ROUND = 128;

/** Steps above the chord that the bass runs through, and that the broken chords do, twice as fast. */
const BASS = [0, 0, 7, 0, 4, 0, 7, 4];
const BROKEN = [0, 2, 4, 7, 4, 2];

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
    notes.push(tone(high, 0, 0.6, 0.12), tone(high * 4, 0, 0.15, 0.016));
  }
  // The bass never rests, which is what drives the tune along.
  notes.push(tone(pitch(tune, chord + BASS[k % 8]) / 2, 0, tune.beat * 0.45, 0.13, 'triangle'));
  for (const half of [0, 1]) {
    const up = BROKEN[(2 * k + half) % BROKEN.length];
    notes.push(tone(pitch(tune, chord + up), (half * tune.beat) / 4, 0.14, 0.03, 'triangle'));
  }
  // A soft thump on the beat, a brush on every second one, and a tick between.
  if (k % 2 === 0) notes.push(tone(140, 0, 0.12, 0.13, 'sine', 50));
  if (k % 4 === 2) notes.push(hiss(0, 0.1, 0.16, 1900));
  if (k % 2 === 1) notes.push(hiss(0, 0.03, 0.1, 7500));
  return notes;
}
