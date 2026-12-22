import { expect, test, type Page } from '@playwright/test';

/** Plays level 1 with some jobs given on the way, then stops the clock. */
async function playSome(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => 'grunionRun' in window);
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    Object.assign(session.sim.left, { tunnel: 1, stairs: 1, dig: 1, slope: 1, sneeze: 1 });
    const jobs = ['tunnel', 'stairs', 'slope', 'sneeze', 'dig'] as const;
    let given = 0;
    while (session.sim.tick < 700) {
      const c = session.sim.crowd.at(given);
      if (c && given < jobs.length && c.x === 140 + given * 20 && session.give(c.id, jobs[given])) given++;
      session.advance(1 / 30);
    }
    session.paused = true;
  });
}

/** Counts cells where the picture and the grid disagree. Edges are smooth, so cells beside one are skipped. */
function disagreements(page: Page): Promise<{ wrong: number; checked: number; kinds: string[] }> {
  return page.evaluate(() => {
    const { session, view } = window.grunionRun;
    const { land, level, edits } = session.sim;
    const w = level.width;
    const picture = view.land.solid(session.sim);
    let wrong = 0;
    let checked = 0;
    for (let y = 1; y < 319; y++) {
      for (let x = 1; x < w - 1; x++) {
        const solid = land[y * w + x] > 0;
        let edge = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) if (land[(y + dy) * w + x + dx] > 0 !== solid) edge = true;
        }
        if (edge) continue;
        checked++;
        if (picture[y * w + x] > 0 !== solid) wrong++;
      }
    }
    return { wrong, checked, kinds: [...new Set(edits.map((e) => e.kind))].sort() };
  });
}

test('holes and planks drawn match the grid, before and after an undo', async ({ page }) => {
  await playSome(page);
  const played = await disagreements(page);
  expect(played.kinds).toEqual(['hole', 'plank', 'slot']);
  expect(played.checked).toBeGreaterThan(150_000);
  expect(played.wrong).toBe(0);

  await page.evaluate(() => {
    window.grunionRun.session.undo(1000);
  });
  const undone = await disagreements(page);
  expect(undone.kinds).toEqual([]);
  expect(undone.wrong).toBe(0);
});

test('fills its space, and follows it when a phone is turned', async ({ page }) => {
  for (const [width, height] of [
    [360, 740],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    if (width === 360) await page.goto('/');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const { width: w, height: h, scale, left, seen } = window.grunionRun.view.camera;
          const canvas = document.querySelector('canvas');
          return {
            fills: canvas?.clientWidth === w && canvas.clientHeight === h,
            tallEnough: scale * 320 <= h + 0.01,
            inside: seen >= 640 || (left >= 0 && left + seen <= 640.01),
            scrolls: document.documentElement.scrollWidth > window.innerWidth,
          };
        }),
      )
      .toEqual({ fills: true, tallEnough: true, inside: true, scrolls: false });
  }
});
