import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

for (const [path, language] of [
  ['/', 'es'],
  ['/en', 'en'],
  ['/nothing-here', 'es'],
] as const) {
  test(`${path} is accessible and stays within its own site`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    const outside: string[] = [];
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('request', (request) => {
      if (!request.url().startsWith(baseURL ?? '')) outside.push(request.url());
    });

    const response = await page.goto(path);
    expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");
    await expect(page.getByRole('heading')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
    expect(outside).toEqual([]);
    expect(problems).toEqual([]);
  });
}

test('fits a phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('heading')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
