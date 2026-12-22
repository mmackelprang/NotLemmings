import { expect, test, type Page } from '@playwright/test';

/** Counts the sounds started, by watching the browser's own audio. */
async function listen(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const counts = { made: 0, notes: 0 };
    Object.assign(window, { counts });
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        counts.made++;
      }
      override createOscillator(): OscillatorNode {
        counts.notes++;
        return super.createOscillator();
      }
    };
  });
  return () => page.evaluate(() => (window as unknown as { counts: { notes: number } }).counts.notes);
}

test('nothing is heard before the first tap, and the switches work', async ({ page }) => {
  const notes = await listen(page);
  await page.goto('/');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as unknown as { counts: { made: number } }).counts.made)).toBe(0);

  await page.getByLabel('Music').uncheck();
  await page.waitForTimeout(400);
  expect(await notes()).toBe(0);
  await page.getByLabel('Music').check();
  await expect.poll(notes).toBeGreaterThan(0);
  await page.getByLabel('Music').uncheck();

  await page.getByRole('button', { name: 'Play' }).click();
  const before = await notes();
  const giveOne = () =>
    page.evaluate(() => {
      const { session } = window.grunionRun;
      while (!session.sim.crowd.some((c) => session.give(c.id, 'tunnel'))) session.advance(1 / 30);
    });
  await giveOne();
  await expect.poll(notes).toBeGreaterThan(before);

  await page.getByRole('button', { name: 'Levels' }).click();
  await page.getByLabel('Sound effects').uncheck();
  await page.reload();
  await expect(page.getByLabel('Music')).not.toBeChecked();
  await expect(page.getByLabel('Sound effects')).not.toBeChecked();
  await page.getByRole('button', { name: 'Play' }).click();
  await giveOne();
  await page.waitForTimeout(300);
  expect(await notes()).toBe(0);
});

test('plays on without sound where the browser has none', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { value: undefined });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.waitForFunction(() => window.grunionRun.session.sim.tick > 50);
  expect(errors).toEqual([]);
});
