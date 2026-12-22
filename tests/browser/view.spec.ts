import { expect, test, type Page } from '@playwright/test';

/** Plays level 1 with some jobs given on the way, then stops the clock. */
async function playSome(page: Page): Promise<void> {
  await page.goto('/#1');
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

/** The cells where the picture and the grid disagree, and the kinds of edit made so far. */
function disagreements(page: Page): Promise<{ wrong: number[]; kinds: string[] }> {
  return page.evaluate(() => {
    const { session, view } = window.grunionRun;
    const { land, edits } = session.sim;
    const picture = view.land.solid(session.sim);
    const wrong: number[] = [];
    land.forEach((cell, i) => {
      if (cell > 0 !== picture[i] > 0) wrong.push(i);
    });
    return { wrong, kinds: [...new Set(edits.map((e) => e.kind))].sort() };
  });
}

test('holes and planks drawn match the grid, before and after an undo', async ({ page }) => {
  await playSome(page);
  const played = await disagreements(page);
  expect(played.kinds).toEqual(['hole', 'plank', 'slot']);

  const undo = (seconds: number) =>
    page.evaluate((seconds) => {
      window.grunionRun.session.undo(seconds);
    }, seconds);
  await undo(5);
  const partly = await disagreements(page);
  await undo(1000);
  const undone = await disagreements(page);
  expect(undone.kinds).toEqual([]);
  // The dune is drawn smooth, so a few cells along its outline differ from the start. Nothing may add to them.
  expect(undone.wrong.length).toBeLessThan(40);
  for (const { wrong } of [played, partly])
    expect(wrong.filter((i) => !undone.wrong.includes(i))).toEqual([]);
});

/** The picture around a point in the level, as colours. */
function around(page: Page, x: number, y: number, reach: number): Promise<number[]> {
  return page.evaluate(
    ([x, y, reach]) => {
      const { camera } = window.grunionRun.view;
      const canvas = document.querySelector<HTMLCanvasElement>('#beach');
      const g = canvas?.getContext('2d');
      if (!canvas || !g) throw new Error('no canvas');
      const k = canvas.width / camera.width;
      const left = ((x - camera.left) * camera.scale - reach) * k;
      const top = (camera.top + y * camera.scale - reach) * k;
      return [...g.getImageData(left, top, 2 * reach * k, 2 * reach * k).data];
    },
    [x, y, reach],
  );
}

test('the crowd, the ring and the pool sign are drawn', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/#1');
  await page.waitForFunction(() => 'grunionRun' in window);
  const { x, y } = await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (session.sim.crowd.at(0)?.state !== 'walk') session.advance(1 / 30);
    session.paused = true;
    return { x: session.sim.crowd[0].x, y: session.sim.crowd[0].y };
  });
  const redraw = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await redraw();
  const plain = await around(page, x, y - 7, 18);

  const spot = await page.evaluate(
    ([x, y]) => {
      const { camera } = window.grunionRun.view;
      const box = document.querySelector<HTMLCanvasElement>('#beach')?.getBoundingClientRect();
      return {
        x: (x - camera.left) * camera.scale,
        y: (box?.top ?? 0) + camera.top + (y - 7) * camera.scale,
      };
    },
    [x, y],
  );
  await page.mouse.move(spot.x, spot.y);
  await redraw();
  expect(await around(page, x, y - 7, 18)).not.toEqual(plain);
  await page.mouse.move(5, 5);
  await redraw();
  expect(await around(page, x, y - 7, 18)).toEqual(plain);

  // The sign is there until the pool comes into view.
  const signSpot = () =>
    page.evaluate(() => window.grunionRun.view.camera.left + window.grunionRun.view.camera.seen - 20);
  const cream = async () => {
    const data = await around(page, await signSpot(), 138, 1);
    return data[0] > 240 && data[1] > 220 && data[2] > 200;
  };
  expect(await cream()).toBe(true);
  await page.evaluate(() => {
    window.grunionRun.view.camera.lookAt(640);
  });
  await redraw();
  expect(await cream()).toBe(false);

  await page.evaluate(() => {
    const { session, view } = window.grunionRun;
    view.camera.lookAt(180);
    while (session.sim.tick > 0) session.undo(1);
  });
  await redraw();
  expect(await around(page, x, y - 7, 18)).not.toEqual(plain);
});

test('turning the phone never shows an empty beach', async ({ page }) => {
  await page.goto('/#1');
  await page.waitForFunction(() => 'grunionRun' in window);
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#beach');
    const g = canvas?.getContext('2d');
    if (!canvas || !g) throw new Error('no canvas');
    const seen: number[] = [];
    Object.assign(window, { seen });
    // Watches after the game's own observer has run, which is the last moment before the screen shows it.
    new ResizeObserver(() => seen.push(g.getImageData(5, 5, 1, 1).data[3])).observe(canvas);
  });
  const count = () => page.evaluate(() => (window as unknown as { seen: number[] }).seen.length);
  await expect.poll(count).toBe(1);
  // One at a time, because quick changes can share a frame.
  for (const width of [500, 600, 700]) {
    const before = await count();
    await page.setViewportSize({ width, height: 600 });
    await expect.poll(count).toBeGreaterThan(before);
  }
  expect(
    await page.evaluate(() => (window as unknown as { seen: number[] }).seen.every((a) => a === 255)),
  ).toBe(true);
});

test('fills its space, and follows it when a phone is turned', async ({ page }) => {
  for (const [width, height] of [
    [360, 740],
    [740, 360],
  ]) {
    await page.setViewportSize({ width, height });
    if (width === 360) await page.goto('/#1');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const { width: w, height: h, scale, left, seen } = window.grunionRun.view.camera;
          const canvas = document.querySelector<HTMLCanvasElement>('#beach');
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

test('each world has a look of its own', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const colours: string[] = [];
  for (const level of [1, 5, 9]) {
    await page.goto('about:blank');
    await page.goto(`/#${level}`);
    await page.waitForFunction(() => window.grunionRun.session.sim.tick > 2);
    // The middle of the sky, clear of the moon.
    colours.push(
      await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('#beach');
        const g = canvas?.getContext('2d');
        if (!canvas || !g) throw new Error('no canvas');
        return [...g.getImageData(canvas.width - 9, canvas.height * 0.45, 1, 1).data].join();
      }),
    );
  }
  expect(new Set(colours).size).toBe(3);
});
