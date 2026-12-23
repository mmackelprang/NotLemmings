import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function faults(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.flatMap(({ id, nodes }) => nodes.map((n) => `${id}: ${n.target.join(' ')}`));
}

async function choose(page: Page, animal: string): Promise<void> {
  await page.goto('/');
  await page.getByRole('radio', { name: animal }).check();
}

const screens: [name: string, open: (page: Page) => Promise<unknown>][] = [
  ['the start screen', (page) => page.goto('/')],
  ['a level', (page) => page.goto('/#4')],
  ['the start screen with dodos', (page) => choose(page, 'Dodos')],
  ['the start screen with meerkats', (page) => choose(page, 'Meerkats')],
  [
    'Show me',
    async (page) => {
      await page.goto('/#4');
      await page.getByRole('button', { name: 'Show me' }).click();
    },
  ],
  [
    'the result',
    async (page) => {
      await page.goto('/#1');
      await page.evaluate(() => {
        const { session } = window.grunionRun;
        while (!session.over) session.advance(1 / 30);
      });
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  ],
];
for (const [name, open] of screens) {
  test(`${name} passes an accessibility check`, async ({ page }) => {
    await open(page);
    expect(await faults(page)).toEqual([]);
  });
}

test('the menus work by keyboard alone', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.locator('#play')).toBeFocused();
  // The choice of animal is one stop, and then the levels.
  for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
  await expect(page.locator('[data-level="2"]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toHaveText('3. Off the high dune');
  // The first stop in a level is the way out.
  await page.keyboard.press('Tab');
  await expect(page.locator('#levels')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-level="2"]')).toBeFocused();
  for (let i = 0; i < 10; i++) await page.keyboard.press('Tab');
  await expect(page.locator('#music')).toBeFocused();
  await page.keyboard.press(' ');
  await expect(page.locator('#music')).not.toBeChecked();
});

test('less motion stands still on the start screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const picture = () =>
    page.evaluate(() => document.querySelector<HTMLCanvasElement>('#poster')?.toDataURL().length ?? 0);
  await expect.poll(picture).toBeGreaterThan(5000);
  const first = await picture();
  await page.waitForTimeout(300);
  expect(await picture()).toBe(first);
});
