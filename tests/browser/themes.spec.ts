import { expect, test } from '@playwright/test';

test('choosing an animal changes the look and the words, and is remembered', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('grunion-run', '{"version":1,"stars":[3,2],"relaxed":false}');
  });
  await page.reload();
  await expect(page.getByRole('radio', { name: 'Grunions' })).toBeChecked();
  const picture = () =>
    page.evaluate(() => document.querySelector<HTMLCanvasElement>('#poster')?.toDataURL() ?? '');
  const before = await picture();

  // A tap anywhere on the card
  await page.getByText('Dodos', { exact: true }).click();
  await expect(page.locator('#tagline')).toContainText('nest');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dodo Run');
  await expect(page).toHaveTitle('Dodo Run');
  await expect(page.getByRole('heading', { name: 'Palm Cove' })).toBeVisible();
  await expect.poll(picture).not.toBe(before);
  // Stars belong to the level, whoever walks it.
  await expect(page.locator('#play')).toHaveText('Play level 3');

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Dodos' })).toBeChecked();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dodo Run');
  await page.locator('[data-level="0"]').click();
  await expect(page.locator('#title')).toHaveText('1. The hill in the way');
  await expect(page.locator('#tip')).toContainText('tap a Dodo');
  await expect(page.locator('#beach')).toHaveAttribute('aria-label', /The island.*tap a Dodo/);

  await page.getByRole('button', { name: 'Levels' }).click();
  await page.getByRole('radio', { name: 'Dodos' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Meerkats' })).toBeChecked();
  await expect(page).toHaveTitle('Meerkat Run');
  await expect(page.getByRole('heading', { name: 'Red Dunes' })).toBeVisible();
});

test('an animal this version does not know becomes a grunion', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('grunion-run', '{"version":1,"stars":[3],"theme":"toString"}');
  });
  await page.goto('/');
  await expect(page.getByRole('radio', { name: 'Grunions' })).toBeChecked();
  await expect(page.locator('#play')).toHaveText('Play level 2');
});

test('meerkats can win a level, and the result speaks of the burrow', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Meerkats' }).check();
  await page.locator('[data-level="0"]').click();
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (!session.over) {
      const c = session.sim.crowd.find((c) => c.x === 160 && c.state === 'walk');
      if (c && session.log.length === 0) session.give(c.id, 'tunnel');
      session.advance(1 / 30);
    }
  });
  await expect(page.locator('#score')).toHaveText('10 of 10 are safe in the burrow.');
});

test('a level keeps its animal to the end when the choice changes in another tab', async ({
  page,
  context,
}) => {
  await page.goto('/#1');
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('radio', { name: 'Dodos' }).check();
  await expect(page.locator('input[value="dodos"]')).toBeChecked();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'grunions');
  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-theme', 'dodos');
  await expect(page.locator('#tagline')).toContainText('nest');
});
