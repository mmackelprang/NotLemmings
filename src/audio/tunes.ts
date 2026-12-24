// How a tune is written down, and how it becomes notes. Each animal has a file of its own tunes.
import { tone, type Note } from './notes.ts';

/** Who plays. The bass and the broken chords are given as steps of the scale above the chord. */
export interface Band {
  /** One for each half beat of a bar. It never rests, which is what drives a tune along. */
  bass: readonly number[];
  /** Twice as fast as the bass. */
  broken: readonly number[];
  /** One note of the melody. */
  lead: (pitch: number) => Note[];
  /** `k` counts the half beats of a bar, from 0 to 7. */
  drums: (k: number) => Note[];
}

export interface Tune {
  band: Band;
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

/** Indexed by `Level.world`. */
export type FiveTunes = readonly [Tune, Tune, Tune, Tune, Tune];

/** Half beats before a tune comes round again. */
export const ROUND = 128;

function pitch({ scale, root }: Tune, step: number): number {
  return root * 2 ** ((scale[step % 7] + 12 * Math.floor(step / 7)) / 12);
}

/** What to play on one half beat, counted from the start of the tune. */
export function tuneNotes(tune: Tune, halfBeat: number): Note[] {
  const { band, beat } = tune;
  const k = halfBeat % ROUND;
  const step = tune.melody[k];
  const chord = tune.chords[Math.floor(k / 8)];
  const notes = band.drums(k % 8);
  if (step !== null) notes.push(...band.lead(pitch(tune, step + 7)));
  notes.push(tone(pitch(tune, chord + band.bass[k % 8]) / 2, 0, beat * 0.45, 0.13, 'triangle'));
  for (const half of [0, 1]) {
    const up = band.broken[(2 * k + half) % band.broken.length];
    notes.push(tone(pitch(tune, chord + up), (half * beat) / 4, 0.14, 0.03, 'triangle'));
  }
  return notes;
}
