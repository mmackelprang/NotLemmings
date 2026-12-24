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

test('the menus work by keyboard alone', async ({ page, browserName }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  // Firefox stops first at the page itself, so that it can be scrolled.
  if (browserName === 'firefox') await page.keyboard.press('Tab');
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
  for (let i = 0; i < 18; i++) await page.keyboard.press('Tab');
  await expect(page.locator('#music')).toBeFocused();
  await page.keyboard.press(' ');
  await expect(page.locator('#music')).not.toBeChecked();
});

test('less motion stands still on the start screen', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const picture = () =>
    page.evaluate(() => {
      const { width, height } = document.querySelector<HTMLCanvasElement>('#poster') ?? {};
      if (!width || !height) return [];
      const g = document.querySelector<HTMLCanvasElement>('#poster')?.getContext('2d');
      return [...(g?.getImageData(0, height * 0.3, width, height * 0.6).data ?? [])].filter(
        (_, i) => i % 7 === 0,
      );
    });
  await expect.poll(async () => new Set(await picture()).size).toBeGreaterThan(50);
  const first = await picture();
  await page.waitForTimeout(300);
  // Browsers may round a colour differently from one frame to the next, but nothing moves.
  expect((await picture()).filter((c, i) => Math.abs(c - first[i]) > 8)).toHaveLength(0);
});

test('nothing is lost when a phone doubles the size of the text', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [address, screen] of [
    ['/', '#start'],
    ['/#12', '#game'],
  ] as const) {
    await page.goto(address);
    await expect(page.locator(screen)).toBeVisible();
    const lost = await page.evaluate((screen) => {
      const all = [...document.querySelectorAll<HTMLElement>(`${screen} *`)];
      const sizes = all.map((el) => parseFloat(getComputedStyle(el).fontSize));
      all.forEach((el, i) => (el.style.fontSize = `${sizes[i] * 2}px`));
      const main = document.querySelector<HTMLElement>(screen);
      const reach = (main?.scrollHeight ?? 0) + 1;
      return all
        .filter((el) => el.matches('button, dd, label, h1, h2, legend'))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < -1 || r.right > window.innerWidth + 1 || r.bottom > reach);
        })
        .map((el) => el.id || el.textContent);
    }, screen);
    expect(lost).toEqual([]);
    const beach = await page.locator('#beach').evaluate((el) => el.clientHeight);
    if (screen === '#game') expect(beach).toBeGreaterThan(300);
  }
});
