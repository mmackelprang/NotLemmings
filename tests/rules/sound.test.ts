import { expect, test } from 'vitest';
import { EFFECTS, LOST, WON } from '../../src/audio/effects.ts';
import { ROUND, TUNES, tuneNotes } from '../../src/audio/tunes.ts';
import { WORLDS } from '../../src/levels/index.ts';

test('a tune for every world, each 64 beats and none like another', () => {
  expect(TUNES).toHaveLength(WORLDS.length);
  for (const tune of TUNES) {
    expect(tune.melody).toHaveLength(ROUND);
    expect(ROUND / 2).toBe(64);
    expect(tune.chords).toHaveLength(ROUND / 8);
  }
  expect(new Set(TUNES.map(({ melody }) => melody.join())).size).toBe(TUNES.length);
});

test('every tune drives along: brisk, with a bass that never rests', () => {
  for (const tune of TUNES) {
    expect(60 / tune.beat).toBeGreaterThanOrEqual(140);
    for (let k = 0; k < ROUND; k++) {
      // Longer than the broken chords, and steady where the thump falls.
      const bass = tuneNotes(tune, k).filter(
        (n) => n.kind === 'tone' && n.wave === 'triangle' && n.long > 0.15 && n.pitch < tune.root * 1.9,
      );
      expect(bass).toHaveLength(1);
    }
  }
});

test('every note can be heard and none is loud', () => {
  const tunes = TUNES.flatMap((tune) => Array.from({ length: ROUND }, (_, i) => tuneNotes(tune, i)));
  for (const together of [...tunes, ...Object.values(EFFECTS), WON, LOST]) {
    for (const note of together) {
      expect(note.pitch).toBeGreaterThan(80);
      expect(note.pitch).toBeLessThan(9000);
      expect(note.loud).toBeLessThan(1);
    }
    // Notes that start together must not add up to a crackle.
    const start = together.filter((note) => note.at === 0 && note.kind === 'tone');
    expect(start.reduce((sum, note) => sum + note.loud, 0)).toBeLessThan(0.5);
  }
});

test('only a sneeze that begins is silent. The bang comes with the hole.', () => {
  const silent = Object.entries(EFFECTS).filter(([, notes]) => notes.length === 0);
  expect(silent.map(([kind]) => kind)).toEqual(['sneeze']);
});
