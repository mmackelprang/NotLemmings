import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('the page asks for nothing from other sites', () => {
  expect(page).not.toMatch(/(src|href)="(https?:)?\/\//);
});

test('the page carries the name of the game', () => {
  expect(page).toContain('<title>Grunion Run</title>');
});
