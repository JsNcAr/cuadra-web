import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const file = (name: string) => ({
  name,
  size: 2048,
  sha256: 'a'.repeat(64),
  url: `/files/x/${name}`,
});

test('has the pages of text in both languages, on a phone too', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.route('**/api/v1/releases', (route) => route.fulfill({ status: 502, body: '' }));
  for (const [path, heading] of [
    ['/como-funciona', 'Cómo funciona'],
    ['/metodologia', 'Metodología y límites'],
    ['/datos', 'Datos'],
    ['/en/como-funciona', 'How it works'],
    ['/en/metodologia', 'Methodology and limits'],
    ['/en/datos', 'Data'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  }
});

test('lists the downloads with their checksums, and how to ask for removal', async ({ page }) => {
  const files = ['listings.parquet', 'listings.parquet.gz', 'map_rent.json'].map(file);
  await page.route('**/api/v1/releases', (route) =>
    route.fulfill({
      json: {
        data: [
          { name: 'bogota-2027-01', built_at: '2027-01-02T12:00:00Z', is_current: true, files },
        ],
      },
    }),
  );
  await page.route('**/config.json', (route) =>
    route.fulfill({
      json: { apiUrl: '/api/v1', filesUrl: '/files', basemapUrl: '/basemap', contact: 'x@y.test' },
    }),
  );
  await page.goto('/');
  await page.getByText('Menú').click();
  await page.getByRole('link', { name: 'Datos' }).click();
  await expect(page.getByRole('link', { name: 'listings.parquet' })).toHaveAttribute(
    'href',
    '/files/x/listings.parquet',
  );
  await expect(page.getByRole('link', { name: 'listings.parquet.gz' })).toHaveCount(0);
  await expect(page.getByText('a'.repeat(64)).first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'x@y.test' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('leads from a figure to the methodology', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Cómo se calcula' }).click();
  await expect(page.getByRole('heading', { name: 'Metodología y límites' })).toBeVisible();
});
