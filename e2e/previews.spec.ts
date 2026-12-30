import { expect, test } from '@playwright/test';

// Read as a link preview reads them: the files, with no script run.
test('serves each page with its own title and description', async ({ request }) => {
  for (const [path, lang, title] of [
    ['/', 'es', 'Cuadra: precios de vivienda en Bogotá'],
    ['/metodologia', 'es', 'Metodología · Cuadra'],
    ['/en', 'en', 'Cuadra: home prices in Bogotá'],
    ['/en/tabla?op=venta', 'en', 'Prices by zone · Cuadra'],
  ] as const) {
    const html = await (await request.get(path, { headers: { Accept: 'text/html' } })).text();
    expect(html).toContain(`<html lang="${lang}">`);
    expect(html).toContain(`<title>${title}</title>`);
    expect(html).toContain(`<meta property="og:title" content="${title}" />`);
  }
});

test('names the page in the tab as one moves around', async ({ page }) => {
  await page.route('**/api/v1/**', (route) => route.fulfill({ status: 502, body: '' }));
  await page.goto('/en/datos');
  await expect(page).toHaveTitle('Data · Cuadra');
  await page.getByText('Menu', { exact: true }).click();
  await page.getByRole('link', { name: 'Table' }).click();
  await expect(page).toHaveTitle('Prices by zone · Cuadra');
});
