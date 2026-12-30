import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Errors and requests to other sites seen by a page. The base map is absent here. */
function watch(page: Page, baseURL = '') {
  const problems: string[] = [];
  const outside: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && !/404|bogota\.pmtiles/.test(message.text())) {
      problems.push(message.text());
    }
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.context().on('request', (request) => {
    if (!request.url().startsWith(baseURL) && !/^(blob|data):/.test(request.url())) {
      outside.push(request.url());
    }
  });
  return { problems, outside };
}

for (const [path, language, legend] of [
  ['/', 'es', 'Arriendo mensual típico'],
  ['/en?op=venta', 'en', 'Typical sale price'],
  ['/nothing-here', 'es', null],
] as const) {
  test(`${path} is accessible and stays within its own site`, async ({ page, baseURL }) => {
    const seen = watch(page, baseURL);
    const response = await page.goto(path);
    expect(response?.headers()['content-security-policy']).toContain("default-src 'self'");
    await expect(page.getByRole('heading')).toBeAttached();
    if (legend) await expect(page.getByRole('region', { name: legend })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
    expect(seen).toEqual({ problems: [], outside: [] });
  });
}

test('shows the figures of the area under the pointer', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: /Arriendo/ })).toBeVisible();
  await expect(page.getByText('menos de 10')).toBeVisible();
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('no map');
  // The two invented localidades sit one above the other around the middle.
  await expect(async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.3);
    await page.mouse.move(box.x + box.width / 2 + 1, box.y + box.height * 0.3);
    await expect(page.locator('.where')).toContainText('Zona Norte', { timeout: 500 });
  }).toPass();
  await expect(page.locator('.where')).toContainText('60 casas');
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.3);
  await expect(page.getByText('Barrios', { exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'mapa de calles' })).toBeVisible();
});

test('fits a phone without scrolling sideways', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('/');
  await expect(page.getByRole('region', { name: /Arriendo/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
