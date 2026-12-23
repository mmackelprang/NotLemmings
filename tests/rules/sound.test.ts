import { expect, test } from 'vitest';
import { EFFECTS, LOST, WON } from '../../src/audio/effects.ts';
import { ROUND, tuneNotes } from '../../src/audio/tunes.ts';
import { THEMES } from '../../src/themes/index.ts';
import { THEME_IDS } from '../../src/themes/theme.ts';

const TUNES = THEME_IDS.flatMap((id) => THEMES[id].tunes);

test('every animal has three tunes, each 64 beats and none like another', () => {
  expect(TUNES).toHaveLength(9);
  for (const tune of TUNES) {
    expect(tune.melody).toHaveLength(ROUND);
    expect(ROUND / 2).toBe(64);
    expect(tune.chords).toHaveLength(ROUND / 8);
  }
  expect(new Set(TUNES.map(({ melody }) => melody.join())).size).toBe(TUNES.length);
});

test('every animal has a band of its own, which plays all its tunes', () => {
  const bands = THEME_IDS.map((id) => new Set(THEMES[id].tunes.map(({ band }) => band)));
  for (const band of bands) expect(band.size).toBe(1);
  expect(new Set(bands.flatMap((band) => [...band])).size).toBe(THEME_IDS.length);
});

test('the melody agrees with the chord on strong beats, but for a passing note or two', () => {
  for (const { melody, chords } of TUNES) {
    const clashes = melody.filter(
      (step, k) => step !== null && k % 4 === 0 && ![0, 2, 4, 6].includes((step - chords[k >> 3] + 7) % 7),
    );
    expect(clashes.length).toBeLessThanOrEqual(1);
  }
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
