import { expect, test, type Page } from '@playwright/test';

/** Plays level 1 with some jobs given on the way, then stops the clock. */
async function playSome(page: Page): Promise<void> {
  await page.goto('/#1');
  await page.waitForFunction(() => 'grunionRun' in window);
  await page.evaluate(() => {
    const { session, view } = window.grunionRun;
    Object.assign(session.sim.left, { tunnel: 1, stairs: 1, dig: 1, slope: 1, sneeze: 1 });
    const jobs = ['tunnel', 'stairs', 'slope', 'sneeze', 'dig'] as const;
    let given = 0;
    while (session.sim.tick < 700) {
      const c = session.sim.crowd.at(given);
      if (c && given < jobs.length && c.x === 140 + given * 20 && session.give(c.id, jobs[given])) given++;
      session.advance(1 / 30);
      // Drawn as it goes, as in play
      if (session.sim.tick % 9 === 0) view.draw(session.sim, 0, 0);
    }
    session.paused = true;
  });
}

/**
 * Where the picture misleads. Edges are worn, so land may be missing beside an opening, but nothing may
 * look solid that is not. Two things are allowed for: smooth curves, and points of crystal hanging down.
 */
function misleading(page: Page): Promise<{ extra: number; missing: number; kinds: string[] }> {
  return page.evaluate(() => {
    const { session, view } = window.grunionRun;
    const { land, edits } = session.sim;
    const { width } = session.level;
    const picture = view.land.solid(session.sim);
    /** Whether a cell this near passes the test. */
    const near = (i: number, reach: number, test: (cell: number) => boolean): boolean => {
      for (let dy = -reach; dy <= reach; dy++)
        for (let dx = -reach; dx <= reach; dx++) {
          const x = (i % width) + dx;
          if (x >= 0 && x < width && test(land[i + dy * width + dx])) return true;
        }
      return false;
    };
    let [extra, missing] = [0, 0];
    land.forEach((cell, i) => {
      if (cell > 0 === picture[i] > 0) return;
      if (cell > 0) missing += near(i, 6, (c) => c === 0) ? 0 : 1;
      else if (!near(i, 1, (c) => c > 0)) {
        const crystal = Array.from({ length: 10 }, (_, k) => i - k * width).some((j) =>
          near(j, 3, (c) => c === 2),
        );
        extra += crystal ? 0 : 1;
      }
    });
    return { extra, missing, kinds: [...new Set(edits.map((e) => e.kind))].sort() };
  });
}

test('holes and planks drawn match the grid, before and after an undo', async ({ page }) => {
  await playSome(page);
  const undo = (seconds: number) =>
    page.evaluate((seconds) => {
      window.grunionRun.session.undo(seconds);
    }, seconds);
  expect(await misleading(page)).toEqual({ extra: 0, missing: 0, kinds: ['hole', 'plank', 'slot'] });
  await undo(5);
  expect(await misleading(page)).toMatchObject({ extra: 0, missing: 0 });
  await undo(1000);
  expect(await misleading(page)).toEqual({ extra: 0, missing: 0, kinds: [] });
});

for (const from of [0, 5, 10, 15])
  test(`what looks solid is solid, in levels ${from + 1} to ${from + 5}`, async ({ page }) => {
    await page.goto('/');
    for (let level = from + 1; level <= from + 5; level++) {
      await page.goto(`/#${level}`);
      await expect(page.locator('#title')).toContainText(`${level}. `);
      expect(await misleading(page), `level ${level}`).toEqual({ extra: 0, missing: 0, kinds: [] });
    }
  });

test('digging down to crystal leaves nothing that looks solid', async ({ page }) => {
  await page.goto('/#5');
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (!session.sim.crowd.some((c) => c.x === 302 && c.state === 'walk' && session.give(c.id, 'dig')))
      session.advance(1 / 30);
    for (let i = 0; i < 200; i++) session.advance(1 / 30);
    session.paused = true;
  });
  expect(await misleading(page)).toEqual({ extra: 0, missing: 0, kinds: ['slot'] });
  // The crystal itself is there to see: green, a little below its top.
  const [r, g] = await around(page, 330, 128, 1);
  expect(g).toBeGreaterThan(r + 40);
});

test('the entrance opens at the start, and shuts after the last arrival or on giving up', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#1');
  const open = (act: string) =>
    page.evaluate((act) => {
      const { session, view } = window.grunionRun;
      const { sim } = session;
      if (act === 'start') session.advance(0.2);
      if (act === 'all out') {
        while (sim.spawned < session.level.count) session.advance(1 / 30);
        // Long enough to fall clear of it
        for (let i = 0; i < 30; i++) session.advance(1 / 30);
      }
      if (act === 'undo') session.undo(5);
      if (act === 'give up') session.giveUp();
      session.advance(0.1);
      view.draw(session.sim, 0.1, 0);
      return (view as unknown as { open: number }).open;
    }, act);
  expect(await open('start')).toBe(1);
  expect(await open('all out')).toBe(0);
  expect(await open('undo')).toBe(1);
  expect(await open('give up')).toBe(0);
});

test('the hills reach the edge of the screen however far the view moves', async ({ page }) => {
  await page.setViewportSize({ width: 391, height: 743 });
  await page.goto('/#12');
  const result = await page.evaluate(() => {
    const { view } = window.grunionRun;
    const { camera } = view;
    camera.lookAt(9999);
    const g = document.createElement('canvas').getContext('2d');
    if (!g) throw new Error('no canvas');
    const ends: number[] = [];
    const real = g.drawImage.bind(g) as (...args: unknown[]) => void;
    g.drawImage = (...args: unknown[]) => {
      const [, x, , w] = args as number[];
      ends.push(x + w);
      real(...args);
    };
    const { backdrop } = view as unknown as {
      backdrop: { draw: (g: unknown, late: number, drift: number, t: number) => void };
    };
    backdrop.draw(g, 0, camera.left * camera.scale, 0);
    return { layers: ends.slice(-3).map((end) => end >= camera.width - 0.01), moved: camera.left > 0 };
  });
  expect(result).toMatchObject({ layers: [true, true, true], moved: true });
});

test('land painted again piece by piece looks the same as all at once', async ({ page }) => {
  await playSome(page);
  const different = await page.evaluate(() => {
    const { session, view } = window.grunionRun;
    const { land } = view as unknown as { land: { whole: CanvasRenderingContext2D; edits: unknown } };
    const look = () => {
      view.draw(session.sim, 0, 0);
      const { canvas } = land.whole;
      return land.whole.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const pieces = look();
    land.edits = undefined;
    const once = look();
    return pieces.reduce((n, v, i) => n + (Math.abs(v - once[i]) > 24 ? 1 : 0), 0);
  });
  expect(different).toBe(0);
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
    const data = await around(page, await signSpot(), 139, 1);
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
  for (const level of [1, 5, 9, 13, 17]) {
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
  expect(new Set(colours).size).toBe(5);
});

test('a blowhole shows how high it reaches, and is gone once its land is dug away', async ({ page }) => {
  await page.goto('/#18');
  const reach = () =>
    page.evaluate(() => {
      const { session, view } = window.grunionRun;
      const { theme } = view as unknown as { theme: { vent: (g: unknown, t: number, high: number) => void } };
      const real = theme.vent;
      const seen: number[] = [];
      theme.vent = (g, t, high) => {
        seen.push(high);
        real(g, t, high);
      };
      view.draw(session.sim, 0, 0);
      theme.vent = real;
      return seen;
    });
  expect(await reach()).toEqual([72, 72, 72]);
  await page.getByRole('button', { name: 'Show me' }).click();
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (session.sim.tick < 580) session.advance(1 / 30);
    session.paused = true;
  });
  // The first is under a plank and the second has been dug out.
  const after = await reach();
  expect(after).toHaveLength(2);
  expect(after[0]).toBeLessThan(4);
  expect(after[1]).toBe(72);
});
