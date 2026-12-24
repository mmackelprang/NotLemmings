import { expect, test, type Page } from '@playwright/test';

/** Opens the game with the clock in the test's hands. */
async function open(page: Page): Promise<void> {
  await page.clock.install({ time: 0 });
  await page.goto('/#1');
  await page.waitForFunction(() => 'grunionRun' in window);
  // Later than any page could take to open. The game does not try to catch up.
  await page.clock.pauseAt(60_000);
}

/** Moves the game on until something is so, without drawing every frame on the way. */
async function runUntil(page: Page, done: () => boolean): Promise<void> {
  await page.evaluate(`(() => {
    const done = ${done.toString()};
    for (let i = 0; i < 10000; i++) {
      if (done()) return;
      window.grunionRun.session.advance(1 / 60);
    }
    throw new Error('it never happened');
  })()`);
  await page.clock.runFor(50);
}

/** Waits out the last look at the beach before the result. */
async function showResult(page: Page): Promise<void> {
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.clock.fastForward(2000);
  await page.clock.runFor(50);
}

/** Where a Grunion is on the page. */
function find(page: Page, id: number): Promise<{ x: number; y: number }> {
  return page.evaluate((id) => {
    const { session, view } = window.grunionRun;
    const { x, y } = session.sim.crowd[id];
    const box = document.querySelector('#beach')?.getBoundingClientRect();
    const { left, top, scale } = view.camera;
    return { x: (box?.x ?? 0) + (x - left) * scale, y: (box?.y ?? 0) + top + (y - 7) * scale };
  }, id);
}

const tick = (page: Page) => page.evaluate(() => window.grunionRun.session.sim.tick);
const jobs = (page: Page) => page.evaluate(() => window.grunionRun.session.log.length);
const firstWalks = () => window.grunionRun.session.sim.crowd[0]?.state === 'walk';

for (const how of ['mouse', 'touch'] as const) {
  test(`level 1 can be won by ${how}`, async ({ page, hasTouch }) => {
    test.skip(how === 'touch' && !hasTouch, 'this device has no touch screen');
    await open(page);
    const press = (x: number, y: number) =>
      how === 'touch' ? page.touchscreen.tap(x, y) : page.mouse.click(x, y);
    const pressOn = async (selector: string) => {
      const box = await page.locator(selector).boundingBox();
      if (!box) throw new Error(`${selector} is not on the page`);
      await press(box.x + box.width / 2, box.y + box.height / 2);
    };
    await runUntil(page, firstWalks);
    await pressOn('[data-job=tunnel]');
    const { x, y } = await find(page, 0);
    await press(x, y);
    await expect(page.locator('[data-job=tunnel] b')).toHaveText('5');
    await page.clock.runFor(50);
    await expect(page.locator('[data-job=tunnel] b')).toHaveText('4');

    await pressOn('#fast');
    await runUntil(page, () => window.grunionRun.session.over);
    await showResult(page);
    await expect(page.getByRole('dialog')).toContainText('Every single one!');
    await expect(page.getByRole('dialog')).toContainText('10 of 10 are safe');
    await pressOn('#again');
    await page.clock.runFor(50);
    await expect(page.getByRole('dialog')).toBeHidden();
    expect(await tick(page)).toBeLessThan(10);
  });
}

test('a press locks on, so a walker cannot slip away', async ({ page }) => {
  await open(page);
  await runUntil(page, firstWalks);
  const { x, y } = await find(page, 0);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await runUntil(page, () => window.grunionRun.session.sim.crowd[0].x > 200);
  await page.mouse.up();
  expect(await page.evaluate(() => window.grunionRun.session.sim.crowd[0].eager)).toBe(true);
});

test('a tap reaches 34 pixels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  await runUntil(page, firstWalks);
  await page.keyboard.press('p');
  const { x, y } = await find(page, 0);
  await page.mouse.click(x, y - 37);
  expect(await jobs(page)).toBe(0);
  await page.mouse.click(x, y - 31);
  expect(await jobs(page)).toBe(1);
});

test('in a crowd, a tap takes the nearest', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.grunionRun.session.changePace(99);
  });
  await runUntil(
    page,
    () => window.grunionRun.session.sim.crowd.filter((c) => c.state === 'walk').length >= 4,
  );
  await page.keyboard.press('p');
  for (const id of [1, 0, 2]) {
    const { x, y } = await find(page, id);
    await page.mouse.click(x + 2, y);
    expect(await page.evaluate((id) => window.grunionRun.session.sim.crowd[id].eager, id)).toBe(true);
    await page.clock.runFor(450);
  }
});

test('an undo in the middle of a press takes the press back', async ({ page }) => {
  await open(page);
  await runUntil(page, () => window.grunionRun.session.sim.tick >= 300);
  const { x, y } = await find(page, 0);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.keyboard.press('z');
  await page.mouse.up();
  expect(await jobs(page)).toBe(0);
});

test('a thumb resting on the beach does not stop another finger', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chrome lets a test use two fingers');
  await open(page);
  await runUntil(page, firstWalks);
  const { x, y } = await find(page, 0);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchEnd', points: { x: number; y: number; id: number }[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
  const thumb = { x: x + 150, y: y - 120, id: 1 };
  await touch('touchStart', [thumb]);
  await touch('touchStart', [thumb, { x, y, id: 2 }]);
  await touch('touchEnd', []);
  expect(await jobs(page)).toBe(1);
});

test('hiding the page pauses the game', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(await page.evaluate(() => window.grunionRun.session.paused)).toBe(true);
});

test('a game taken off the page stops listening', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.grunionRun.dispose();
  });
  await page.keyboard.press('p');
  await page.locator('#fast').click();
  expect(
    await page.evaluate(() => [window.grunionRun.session.paused, window.grunionRun.session.fast]),
  ).toEqual([false, false]);
});

test('movement past 12 pixels in any direction is a drag, not a tap', async ({ page }) => {
  await open(page);
  await runUntil(page, firstWalks);
  const { x, y } = await find(page, 0);
  for (const [dx, dy, given] of [
    [0, -14, 0],
    [14, 0, 0],
    [6, -6, 1],
  ]) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy);
    await page.mouse.up();
    expect(await jobs(page)).toBe(given);
  }
});

test('dragging and the arrow keys move the view on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page);
  const left = () => page.evaluate(() => window.grunionRun.view.camera.left);
  const start = await left();
  await page.mouse.move(300, 300);
  await page.mouse.down();
  await page.mouse.move(200, 300, { steps: 5 });
  await page.mouse.up();
  const dragged = await left();
  expect(dragged).toBeGreaterThan(start + 60);
  await page.keyboard.press('ArrowLeft');
  expect(await left()).toBeCloseTo(dragged - 40, 5);
});

test('the keyboard pauses, speeds up, undoes and chooses', async ({ page }) => {
  await open(page);
  await runUntil(page, () => window.grunionRun.session.sim.tick >= 200);
  // Space must pause even just after a button was clicked.
  await page.locator('[data-job=tunnel]').click();
  await page.keyboard.press(' ');
  const stopped = await tick(page);
  await page.clock.runFor(1000);
  expect(await tick(page)).toBe(stopped);
  await expect(page.locator('#pause')).toHaveText(/Go/);

  await page.keyboard.press('z');
  expect(await tick(page)).toBe(stopped - 150);

  await page.keyboard.press('p');
  await page.keyboard.press('f');
  await page.clock.runFor(1000);
  await expect(page.locator('#fast')).toHaveAttribute('aria-pressed', 'true');
  expect(await tick(page)).toBeGreaterThan(stopped - 150 + 100);
  await page.keyboard.press('1');
  await expect(page.locator('[data-job=tunnel]')).toHaveAttribute('aria-pressed', 'true');
});

test('a level can be won by keyboard alone', async ({ page }) => {
  await open(page);
  await runUntil(page, () => window.grunionRun.session.sim.tick >= 200);
  await page.keyboard.press('Space');
  // A mouse left lying on someone must not take the ring.
  const { x, y } = await find(page, 1);
  await page.mouse.move(x, y);
  // Even with a button in focus, Enter gives the job once someone is chosen.
  await page.locator('#fast').focus();
  await page.keyboard.press('1');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('#beach')).toBeFocused();
  await page.keyboard.press('Enter');
  expect(await jobs(page)).toBe(1);
  const given = () => page.evaluate(() => window.grunionRun.session.log.at(-1));
  // The one in front comes first, and the arrows go along the line from there.
  expect(await given()).toMatchObject({ id: 0, job: 'tunnel' });
  await page.keyboard.press('ArrowUp');
  await page.clock.runFor(50);
  const ringed = () => page.locator('#beach').evaluate((el) => el.style.cursor);
  expect(await ringed()).toBe('pointer');
  await page.keyboard.press('Enter');
  // The next one along, behind the one that already has a spade.
  expect(await given()).toMatchObject({ id: 1, job: 'tunnel' });
  await page.keyboard.press('Space');
  await runUntil(page, () => window.grunionRun.session.over);
  await showResult(page);
  await expect(page.locator('#next')).toBeFocused();
});

test('a job can be given while paused', async ({ page }) => {
  await open(page);
  await runUntil(page, firstWalks);
  await page.locator('#pause').click();
  const { x, y } = await find(page, 0);
  await page.mouse.click(x, y);
  await page.clock.runFor(50);
  await expect(page.locator('[data-job=tunnel] b')).toHaveText('4');
});

test('pace goes up and down, but not below the start', async ({ page }) => {
  await open(page);
  const pace = page.locator('#pace');
  for (const [button, shows] of [
    ['#slower', '40'],
    ['#faster', '50'],
    ['#slower', '40'],
  ]) {
    await page.locator(button).click();
    await page.clock.runFor(50);
    await expect(pace).toHaveText(shows);
  }
});

test('giving up asks first, and the level can then be rewound', async ({ page }) => {
  await open(page);
  await runUntil(page, () => window.grunionRun.session.sim.tick >= 400);
  const giveUp = page.locator('#give-up');
  await giveUp.click();
  await page.clock.runFor(50);
  await expect(giveUp).toHaveText(/Sure\?/);
  await page.clock.fastForward(3000);
  await page.clock.runFor(50);
  await expect(giveUp).toHaveText(/Give up/);
  expect(await jobs(page)).toBe(0);

  await giveUp.click();
  // The second half of a double tap is not an answer.
  await giveUp.click();
  expect(await jobs(page)).toBe(0);
  await page.clock.runFor(500);
  await giveUp.click();
  await runUntil(page, () => window.grunionRun.session.over);
  await showResult(page);
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Not this time!');
  await expect(dialog).toContainText('You need 5');

  // Escape must not leave a finished level with nothing to do, and the game's keys must not act behind it.
  await page.keyboard.press('Escape');
  await page.clock.runFor(50);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('z');
  expect(await page.evaluate(() => window.grunionRun.session.over)).toBe(true);
  await page.getByRole('button', { name: 'Rewind 10 seconds' }).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => window.grunionRun.session.over)).toBe(false);
  // Space must pause now, not press Give up again.
  await page.keyboard.press(' ');
  expect(await page.evaluate(() => window.grunionRun.session.paused)).toBe(true);
});

test('running out of time does not become a trap', async ({ page }) => {
  await open(page);
  await page.locator('#fast').click();
  for (const seconds of [10, 20]) {
    await runUntil(page, () => window.grunionRun.session.over);
    // Pausing during the last look must not leave the rewound game standing still.
    await page.keyboard.press('p');
    await showResult(page);
    await page.getByRole('button', { name: `Rewind ${seconds} seconds` }).click();
    expect(await tick(page)).toBe((180 - seconds) * 30);
    expect(await page.evaluate(() => window.grunionRun.session.fast)).toBe(false);
    expect(await page.evaluate(() => window.grunionRun.session.paused)).toBe(false);
  }
  // Twenty seconds is enough to dig through and get home.
  await runUntil(page, () => {
    const { session } = window.grunionRun;
    const c = session.sim.crowd.find((c) => c.dir === 1 && c.x > 240 && c.state === 'walk');
    return session.log.length > 0 || (c !== undefined && session.give(c.id, 'tunnel'));
  });
  await runUntil(page, () => window.grunionRun.session.over);
  expect(await page.evaluate(() => window.grunionRun.session.sim.home)).toBeGreaterThanOrEqual(5);
});

test('a double tap spends one job, and a later tap another', async ({ page }) => {
  await open(page);
  await page.evaluate(() => {
    window.grunionRun.session.changePace(99);
  });
  await runUntil(
    page,
    () => window.grunionRun.session.sim.crowd.filter((c) => c.state === 'walk').length >= 4,
  );
  await page.keyboard.press('p');
  const { x, y } = await find(page, 1);
  await page.mouse.click(x, y);
  await page.clock.runFor(150);
  await page.mouse.click(x, y);
  const left = () => page.evaluate(() => window.grunionRun.session.sim.left.tunnel);
  expect(await left()).toBe(4);
  await expect(page.locator('#tip')).toBeHidden();
  await page.clock.runFor(400);
  await page.mouse.click(x, y);
  expect(await left()).toBe(3);
});

test('turning the phone and back keeps the place', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await open(page);
  await page.keyboard.press('ArrowLeft');
  const left = () => page.evaluate(() => window.grunionRun.view.camera.left);
  const before = await left();
  await page.setViewportSize({ width: 760, height: 360 });
  await page.clock.runFor(100);
  expect(await left()).not.toBeCloseTo(before, 0);
  await page.keyboard.press('ArrowRight');
  await page.setViewportSize({ width: 390, height: 760 });
  await page.clock.runFor(100);
  expect(await left()).toBeCloseTo(before, 5);
});

test('the tip can be put away', async ({ page }) => {
  await open(page);
  await expect(page.locator('#tip')).toContainText('Tap Tunnel');
  await page.locator('#tip').click();
  await expect(page.locator('#tip')).toBeHidden();
});

for (const [width, height] of [
  [360, 640],
  [390, 844],
  [667, 375],
  [820, 1180],
  [1440, 900],
]) {
  test(`everything fits at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    await page.clock.runFor(100);
    const small = await page.evaluate(() => {
      const problems: string[] = [];
      if (document.documentElement.scrollWidth > window.innerWidth)
        problems.push('the page scrolls sideways');
      for (const b of document.querySelectorAll<HTMLElement>('#dock button, #tip')) {
        const r = b.getBoundingClientRect();
        const wide = b.matches('.job') ? 52 : 44;
        const name = b.id === '' ? b.className : b.id;
        if (r.width < wide || r.height < 44) problems.push(`${name} is ${r.width} by ${r.height}`);
        if (r.left < 0 || r.right > window.innerWidth || r.bottom > window.innerHeight)
          problems.push(`${name} is cut off`);
      }
      const beach = document.querySelector('#beach')?.getBoundingClientRect().height ?? 0;
      if (beach < window.innerHeight * 0.5) problems.push(`the beach is only ${beach} high`);
      return problems;
    });
    expect(small).toEqual([]);
  });
}
