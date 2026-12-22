import { expect, test, type Page } from '@playwright/test';

/** The colour of the beach picture at a point given as fractions of its size. */
function colour(page: Page, x: number, y: number): Promise<number[]> {
  return page.locator('#beach').evaluate(
    (el, at) => {
      const canvas = el as HTMLCanvasElement;
      const g = canvas.getContext('2d');
      if (!g) throw new Error('no canvas');
      const pixel = g.getImageData(Math.floor(canvas.width * at.x), Math.floor(canvas.height * at.y), 1, 1);
      return [...pixel.data];
    },
    { x, y },
  );
}

/** Sand is warm and the sea is cool, so comparing red with blue tells them apart. */
async function expectBeach(page: Page): Promise<void> {
  await expect
    .poll(async () => {
      const [sand, sea] = [await colour(page, 0.7, 0.9), await colour(page, 0.7, 0.6)];
      return { sand: sand[0] > sand[2], sea: sea[2] > sea[0] };
    })
    .toEqual({ sand: true, sea: true });
}

test('shows a blank beach that fills the window', async ({ page }) => {
  await page.goto('/');
  await expectBeach(page);
  const size = page.viewportSize();
  expect(await page.locator('#beach').boundingBox()).toEqual({ x: 0, y: 0, ...size });
});

test('redraws when the phone is turned, without sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  await expectBeach(page);
  await page.setViewportSize({ width: 740, height: 360 });
  await expect
    .poll(() =>
      page.locator('#beach').evaluate((el) => {
        const canvas = el as HTMLCanvasElement;
        return canvas.width / canvas.height;
      }),
    )
    .toBeCloseTo(740 / 360, 1);
  await expectBeach(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
