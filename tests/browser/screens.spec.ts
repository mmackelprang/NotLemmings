import { expect, test, type Page } from '@playwright/test';

/** Plays the level on the page with its worked solution, as if the player had done it, and waits for the result. */
async function solve(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const { session } = window.grunionRun;
    for (let i = 0; i < 50_000 && !session.over; i++) {
      const c = session.sim.crowd.find((c) => c.x === 160 && c.state === 'walk');
      if (c && session.log.length === 0) session.give(c.id, 'tunnel');
      session.advance(1 / 30);
    }
    await new Promise((r) => setTimeout(r, 1500));
  });
}

const stored = (page: Page) => page.evaluate(() => localStorage.getItem('grunion-run'));
const level = (page: Page, n: number) => page.locator(`[data-level="${n - 1}"]`);

test('a new player reaches level 1 in one tap', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Grunion Run');
  await expect(page.locator('#worlds button')).toHaveCount(20);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('#title')).toHaveText('1. The dune in the way');
  await page.waitForFunction(() => window.grunionRun.session.sim.tick > 5);
});

test('stars are earned, shown and kept, and Next goes on', async ({ page }) => {
  await page.goto('/#1');
  await solve(page);
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('img', { name: '3 of 3 stars' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next level' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toHaveText('2. One step up');
  await expect(dialog).toBeHidden();

  await page.reload();
  await expect(page.locator('#title')).toHaveText('2. One step up');
  await page.getByRole('button', { name: 'Levels' }).click();
  await expect(level(page, 1)).toHaveAccessibleName(/3 of 3 stars/);
  await expect(level(page, 2)).toHaveAccessibleName(/Next/);
  await expect(level(page, 2)).toBeFocused();
  await expect(page.locator('#play')).toHaveText('Play level 2');
});

test('leaving during the last look keeps the stars', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (!session.over) {
      const c = session.sim.crowd.find((c) => c.x === 160 && c.state === 'walk');
      if (c && session.log.length === 0) session.give(c.id, 'tunnel');
      session.advance(1 / 30);
    }
    // At once, because the last look is short and some browsers are slow to test.
    return new Promise<void>((r) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          document.querySelector<HTMLElement>('#levels')?.click();
          r();
        }),
      ),
    );
  });
  await expect(level(page, 1)).toHaveAccessibleName(/3 of 3 stars/);
});

test('Show me plays by itself, earns nothing, and hands over', async ({ page }) => {
  await page.goto('/#1');
  await page.getByRole('button', { name: 'Show me' }).click();
  await expect(page.locator('#tip')).toContainText('Watch how');
  await expect(page.locator('#undo')).toBeHidden();
  await expect(page.locator('[data-job=tunnel]')).toBeDisabled();
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (!session.over) session.advance(1 / 30);
  });
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Your turn!');
  await expect(dialog.getByRole('img')).toHaveCount(0);
  expect(await stored(page)).toBeNull();
  await page.getByRole('button', { name: 'Try it' }).click();
  await expect(page.locator('#undo')).toBeVisible();
  expect(await page.evaluate(() => window.grunionRun.session.show)).toBe(false);

  // A double tap must not start it and stop it again.
  await page.evaluate(() => {
    for (const id of ['#show-me', '#let-me-try']) document.querySelector<HTMLElement>(id)?.click();
  });
  expect(await page.evaluate(() => window.grunionRun.session.show)).toBe(true);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Let me try' }).click();
  await expect(page.locator('#tip')).toContainText('Tap Tunnel');
});

test('Back leaves a level, however many were played', async ({ page }) => {
  await page.goto('/');
  await level(page, 1).click();
  await solve(page);
  await page.getByRole('button', { name: 'Next level' }).click();
  await expect(page.locator('#title')).toHaveText('2. One step up');
  await page.goBack();
  await expect(page.locator('#start')).toBeVisible();
  await expect(page.locator('#game')).toBeHidden();
  await page.goForward();
  await expect(page.locator('#title')).toHaveText('2. One step up');
});

test('a double tap on Levels goes back only once', async ({ page }) => {
  await page.goto('/#5');
  await page.goto('/');
  await level(page, 1).click();
  await page.evaluate(() => {
    const levels = document.querySelector<HTMLElement>('#levels');
    levels?.click();
    levels?.click();
  });
  await expect(page.locator('#start')).toBeVisible();
  await page.waitForTimeout(200);
  expect(new URL(page.url()).hash).toBe('');
});

test('stars count from the moment they are earned, and a worse result does not replace them', async ({
  page,
}) => {
  await page.goto('/#1');
  /** Plays until this many are home, and leaves. */
  const leaveWith = async (home: number) => {
    await page.evaluate((home) => {
      const { session } = window.grunionRun;
      while (session.sim.home < home) {
        const c = session.sim.crowd.find((c) => c.x === 160 && c.state === 'walk');
        if (c && session.log.length === 0) session.give(c.id, 'tunnel');
        session.advance(1 / 30);
      }
      window.grunionRun.frame(0);
    }, home);
    await page.getByRole('button', { name: 'Levels' }).click();
  };
  await leaveWith(8);
  await expect(level(page, 1)).toHaveAccessibleName(/2 of 3 stars/);
  await level(page, 1).click();
  await leaveWith(5);
  await expect(level(page, 1)).toHaveAccessibleName(/2 of 3 stars/);
  await page.reload();
  await expect(level(page, 1)).toHaveAccessibleName(/2 of 3 stars/);
});

test('two tabs add to each other, and a later version is left alone', async ({ page, context }) => {
  await page.goto('/');
  const other = await context.newPage();
  await other.goto('/#1');
  await solve(other);
  await expect(level(page, 1)).toHaveAccessibleName(/3 of 3 stars/);
  await page.getByLabel('No time limit').check();
  expect(await stored(other)).toContain('"stars":[3]');

  const later = '{"version":2,"stars":[3,3,3]}';
  await page.evaluate((later) => {
    localStorage.setItem('grunion-run', later);
  }, later);
  await page.reload();
  await page.getByLabel('Music').uncheck();
  expect(await stored(page)).toBe(later);
});

test('the last level has no next, and the result opens again after Escape without a fuss', async ({
  page,
}) => {
  await page.goto('/#20');
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    Object.assign(session.level, { goal: 0 });
    session.giveUp();
    while (!session.over) session.advance(1 / 30);
  });
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next level' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeVisible();
});

test('after Next by keyboard, Space pauses', async ({ page }) => {
  await page.goto('/#1');
  await page.locator('#give-up').focus();
  await solve(page);
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toHaveText('2. One step up');
  await page.keyboard.press(' ');
  expect(await page.evaluate(() => window.grunionRun.session.paused)).toBe(true);
  await expect(page.locator('#give-up')).toHaveText(/Give up/);
});

test('No time limit is remembered', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('No time limit').check();
  await page.reload();
  await expect(page.getByLabel('No time limit')).toBeChecked();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('#time')).toHaveText('No rush');
});

for (const [name, script] of [
  ['blocked', "Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });"],
  ['full', "Storage.prototype.setItem = () => { throw new Error('full'); };"],
  ['nonsense', 'localStorage.setItem(\'grunion-run\', \'{"version":1,"stars":{"a":9},"relaxed":4}\');'],
  ['garbled', "localStorage.setItem('grunion-run', '{oops');"],
]) {
  test(`plays with storage ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(script);
    await page.goto('/');
    await page.getByLabel('No time limit').check();
    await level(page, 1).click();
    await solve(page);
    await page.getByRole('button', { name: 'All levels' }).click();
    await expect(level(page, 1)).toHaveAccessibleName(/3 of 3 stars/);
    expect(errors).toEqual([]);
  });
}

test('on a narrow screen the view follows the fish to the pool, unless the player takes over', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.clock.install({ time: 0 });
  await page.goto('/#1');
  await page.waitForFunction(() => 'grunionRun' in window);
  await page.clock.pauseAt(60_000);
  // Draws ten frames a second, which is plenty to see where the view goes.
  const watch = (seconds: number) =>
    page.evaluate((frames) => {
      for (let i = 0; i < frames; i++) window.grunionRun.frame(0.1);
    }, seconds * 10);
  const left = () => page.evaluate(() => window.grunionRun.view.camera.left);
  const to = (x: number) =>
    page.evaluate((x) => {
      const { session } = window.grunionRun;
      while (session.sim.crowd.every((c) => c.x < x)) {
        const c = session.sim.crowd.find((c) => c.x === 160 && c.state === 'walk');
        if (c && session.log.length === 0) session.give(c.id, 'tunnel');
        session.advance(1 / 30);
      }
    }, x);
  await to(320);
  await watch(1.5);
  expect(await left()).toBeGreaterThan(60);

  // The player looks back, and the view stays there.
  for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowLeft');
  expect(await left()).toBe(0);
  await watch(6.5);
  expect(await left()).toBe(0);
  // Until someone gets home.
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (session.sim.home === 0) session.advance(1 / 30);
  });
  await watch(1.5);
  const shown = await page.evaluate(() => {
    const { camera } = window.grunionRun.view;
    return camera.left + camera.seen > 550;
  });
  expect(shown).toBe(true);
});

test('on a narrow screen, fish that still need a job stay in view', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the same size either way, and drawing it once is enough');
  await page.setViewportSize({ width: 390, height: 760 });
  await page.clock.install({ time: 0 });
  await page.goto('/#3');
  await page.waitForFunction(() => 'grunionRun' in window);
  await page.clock.pauseAt(60_000);
  // Taps each one a second after it lands, wherever it is on the page.
  const missed: number[] = [];
  for (let id = 0; id < 10; id++) {
    const at = await page.evaluate((id) => {
      const game = window.grunionRun;
      const { view } = game;
      const ready = () => {
        const c = game.session.sim.crowd.at(id);
        return c?.id === id && c.state === 'walk' && c.t > 20;
      };
      for (let i = 0; i < 2000 && !ready(); i++) game.frame(1 / 10);
      const { x, y } = game.session.sim.crowd[id];
      const box = document.querySelector('#beach')?.getBoundingClientRect();
      const { left, top, scale, width } = view.camera;
      return { x: (x - left) * scale, y: (box?.y ?? 0) + top + (y - 7) * scale, width };
    }, id);
    if (at.x < 0 || at.x > at.width) missed.push(id);
    else await page.mouse.click(at.x, at.y);
    await page.clock.fastForward(420);
  }
  expect(missed).toEqual([]);
  expect(await page.evaluate(() => window.grunionRun.session.sim.left.balloon)).toBe(0);
  // Even at Fast, the ending is in view.
  await page.keyboard.press('f');
  const pool = await page.evaluate(() => {
    const game = window.grunionRun;
    for (let i = 0; i < 1000 && !game.session.over; i++) game.frame(0.1);
    const { left, seen } = game.view.camera;
    return { x: game.session.level.pool.x, left, right: left + seen };
  });
  expect(pool.x).toBeGreaterThan(pool.left);
  expect(pool.x).toBeLessThan(pool.right);
});

test('a rewind goes back to where the goal can still be reached, and looks there', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto('/#4');
  await page.evaluate(() => {
    const { session, view } = window.grunionRun;
    while (!session.over) session.advance(1 / 30);
    view.camera.lookAt(640);
  });
  const rewind = page.getByRole('button', { name: /^Rewind \d+ seconds$/ });
  await expect(rewind).toBeVisible();
  const now = await page.evaluate(
    () =>
      new Promise((resolve) => {
        document.querySelector<HTMLElement>('#rewind')?.click();
        const { session, view } = window.grunionRun;
        const { camera } = view;
        const near = session.sim.crowd.some((c) => c.x > camera.left && c.x < camera.left + camera.seen);
        resolve({ canWin: session.level.count - session.sim.gone >= session.level.goal, near });
      }),
  );
  expect(now).toEqual({ canWin: true, near: true });
});

test('a rewind takes back the job that lost the level', async ({ page }) => {
  await page.goto('/#11');
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    // Too far along: everyone who follows falls the whole way.
    while (!session.over) {
      const c = session.sim.crowd.find((c) => c.x === 360 && c.state === 'walk');
      if (c && session.log.length === 0) session.give(c.id, 'dig');
      session.advance(1 / 30);
    }
  });
  await page.getByRole('button', { name: /^Rewind/ }).click();
  expect(
    await page.evaluate(() => {
      const { sim } = window.grunionRun.session;
      return { digs: sim.left.dig, lost: sim.gone };
    }),
  ).toEqual({ digs: 2, lost: 0 });
});

test('a rewind after giving up goes back to where the goal can still be reached', async ({ page }) => {
  await page.goto('/#4');
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    const { count, goal } = session.level;
    while (count - session.sim.gone >= goal) session.advance(1 / 30);
    for (let i = 0; i < 100; i++) session.advance(0.1);
    session.giveUp();
    while (!session.over) session.advance(1 / 30);
  });
  await page.getByRole('button', { name: /^Rewind/ }).click();
  expect(
    await page.evaluate(() => {
      const { level, sim } = window.grunionRun.session;
      return level.count - sim.gone >= level.goal;
    }),
  ).toBe(true);
});

test('saved nonsense is replaced', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('grunion-run', '{not json');
  });
  await page.reload();
  await page.getByLabel('No time limit').click();
  expect(await page.evaluate(() => localStorage.getItem('grunion-run'))).toContain('"relaxed":true');
});

test('a player who is stuck is told what to do', async ({ page }) => {
  await page.goto('/#1');
  const tip = page.locator('#tip');
  const play = (seconds: number) =>
    page.evaluate((frames) => {
      // Nobody looks at the picture here, and drawing it is slow.
      window.grunionRun.view.draw = () => undefined;
      for (let i = 0; i < frames; i++) window.grunionRun.frame(0.1);
    }, seconds * 10);
  await play(40);
  await expect(tip).toContainText('Tap Tunnel');
  await play(45);
  await expect(tip).toContainText('Stuck?');
  await page.keyboard.press('z');
  await expect(tip).toBeHidden();
  await page.goto('/#4');
  await page.waitForFunction(() => window.grunionRun.session.level.count === 12);
  await play(25);
  await expect(tip).toContainText('Too many');
});

test('undo leaves the view where the player put it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.goto('/#12');
  const left = () => page.evaluate(() => window.grunionRun.view.camera.left);
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    while (session.sim.tick < 600) session.advance(1 / 30);
  });
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  const before = await left();
  expect(before).toBeGreaterThan(300);
  await page.keyboard.press('z');
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) window.grunionRun.frame(0.1);
  });
  expect(await left()).toBe(before);
});

test('a guard left alone gets a hint', async ({ page }) => {
  await page.goto('/#4');
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    Object.assign(session.sim.left, { guard: 20 });
    while (session.sim.spawned < session.level.count) {
      for (const c of session.sim.crowd) if (c.state === 'walk') session.give(c.id, 'guard');
      session.advance(1 / 30);
    }
    while (session.sim.crowd.some((c) => c.state !== 'guard')) {
      for (const c of session.sim.crowd) if (c.state === 'walk') session.give(c.id, 'guard');
      session.advance(1 / 30);
    }
  });
  await expect(page.locator('#tip')).toContainText('Let go');

  // With the goal met it says to finish instead.
  await page.evaluate(() => {
    const { session } = window.grunionRun;
    session.undo(1 / 30);
    Object.assign(session.level, { goal: 0 });
    document.querySelector<HTMLElement>('#undo')?.click();
    // Undo makes the level again, so the extra guards have to be handed out again.
    Object.assign(session.sim.left, { guard: 20 });
    while (
      session.sim.crowd.some((c) => c.state !== 'guard' && c.state !== 'lost') ||
      session.sim.spawned < session.level.count
    ) {
      for (const c of session.sim.crowd) if (c.state === 'walk') session.give(c.id, 'guard');
      session.advance(1 / 30);
    }
  });
  await expect(page.locator('#tip')).toContainText('Finish');
});

for (const [width, height, animal = 'Grunions'] of [
  [360, 640],
  [390, 844],
  [568, 320],
  [640, 360],
  [667, 375],
  [820, 1180],
  [1440, 900],
  [360, 640, 'Dodos'],
  [360, 640, 'Meerkats'],
] as const) {
  for (const from of [0, 5, 10, 15])
    test(`the start screen and levels ${from + 1} to ${from + 5} fit at ${width} by ${height} with ${animal}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await page.getByRole('radio', { name: animal }).check();
      const problems = await page.evaluate(async (from) => {
        const found: string[] = [];
        const check = (where: string, selector: string) => {
          if (document.documentElement.scrollWidth > window.innerWidth)
            found.push(`${where} scrolls sideways`);
          for (const b of document.querySelectorAll<HTMLElement>(selector)) {
            const r = b.getBoundingClientRect();
            if (r.width === 0) continue;
            const name = `${where}: ${b.id || (b.dataset.job ?? b.dataset.level ?? b.tagName)}`;
            if (r.width < 44 || r.height < 44) found.push(`${name} is ${r.width} by ${r.height}`);
            // On the smallest phones the jobs slide sideways, inside their own row. Seven do on slightly larger ones.
            const room = document.querySelectorAll('.job').length > 6 ? 740 : 660;
            const slides = b.matches('.job') && window.innerWidth < room && window.innerHeight < 480;
            if (slides) continue;
            if (r.left < 0 || r.right > window.innerWidth) found.push(`${name} is cut off`);
            if (where !== 'start' && r.bottom > window.innerHeight) found.push(`${name} is below the screen`);
          }
        };
        check('start', '#start button, #start label');
        const play = document.querySelector('#play')?.getBoundingClientRect();
        if (!play || play.bottom > window.innerHeight) found.push('Play is below the screen');
        for (let i = from; i < from + 5; i++) {
          document.querySelector<HTMLElement>(`[data-level="${i}"]`)?.click();
          check(`level ${i + 1}`, '#game button');
          const beach = document.querySelector('#beach')?.clientHeight ?? 0;
          if (beach < window.innerHeight * 0.5) found.push(`level ${i + 1}: the beach is only ${beach} high`);
          history.back();
          await new Promise((r) => {
            window.addEventListener('popstate', r, { once: true });
          });
        }
        return found;
      }, from);
      expect(problems).toEqual([]);
    });
}
