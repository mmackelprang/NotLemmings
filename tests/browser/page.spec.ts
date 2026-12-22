import { expect, test } from '@playwright/test';

test('the page opens cleanly and says which commit it is', async ({ page, baseURL }) => {
  const problems: string[] = [];
  const elsewhere: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith('data:') && !url.startsWith(baseURL ?? '')) elsewhere.push(url);
  });

  await page.goto('/');

  await expect(page).toHaveTitle('Grunion Run');
  await expect(page.locator('#build')).toHaveText(/^Preview [0-9a-f]{7,}$/);
  expect(problems).toEqual([]);
  expect(elsewhere).toEqual([]);
});
