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

  // One switch for all of it during a level.
  const sound = page.getByRole('button', { name: 'Sound' });
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(100);
  const quiet = await notes();
  await giveOne();
  await page.waitForTimeout(200);
  expect(await notes()).toBe(quiet);
  await sound.click();

  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(page.getByLabel('Music')).toBeChecked();
  await page.getByLabel('Music').uncheck();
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

/** Keeps the audio player and every pitch it plays where a test can see them. */
async function record(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        Object.assign(window, { audio: this });
      }
      override createOscillator(): OscillatorNode {
        const made = super.createOscillator();
        const set = made.frequency.setValueAtTime.bind(made.frequency);
        made.frequency.setValueAtTime = (pitch, at) => {
          const played = ((window as unknown as { played?: number[] }).played ??= []);
          played.push(Math.round(pitch));
          return set(pitch, at);
        };
        return made;
      }
    };
  });
}

function heard(page: Page, pitch: number): Promise<boolean> {
  return page.evaluate(
    (pitch) => (window as unknown as { played?: number[] }).played?.includes(pitch) ?? false,
    pitch,
  );
}

test('falls silent while the page is hidden, and each world has its tune', async ({ page }) => {
  await record(page);
  const state = () =>
    page.evaluate(() => (window as unknown as { audio?: AudioContext }).audio?.state ?? 'none');
  await page.goto('/#1');
  await page.locator('#fast').click();
  await expect.poll(state).toBe('running');
  const hide = (hidden: boolean) =>
    page.evaluate((hidden) => {
      Object.defineProperty(document, 'hidden', { value: hidden, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await expect.poll(state).toBe('suspended');
  await hide(false);
  await expect.poll(state).toBe('running');

  // The lowest note of the first chord in Coral Caves: half of 294.
  await page.getByRole('button', { name: 'Levels' }).click();
  await page.locator('[data-level="4"]').click();
  await expect.poll(() => heard(page, 147)).toBe(true);
});

test('each animal has its own music, which starts as soon as it is chosen', async ({ page }) => {
  await record(page);
  await page.goto('/');
  // The lowest bass note of each first tune.
  for (const [name, low] of [
    ['Meerkats', 139],
    ['Dodos', 117],
    ['Grunions', 131],
  ] as const) {
    await page.evaluate(() => Object.assign(window, { played: [] }));
    await page.getByText(name, { exact: true }).click();
    await expect.poll(() => heard(page, low)).toBe(true);
  }
});
