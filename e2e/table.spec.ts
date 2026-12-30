import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('gives the figures as a table that sorts, reached from the menu', async ({ page }) => {
  await page.goto('/?op=venta');
  await page.getByText('Menú').click();
  await page.getByRole('link', { name: 'Tabla' }).click();
  await expect(page).toHaveURL(/\/tabla\?op=venta/);
  await expect(page.getByRole('heading', { name: 'Precios por zona' })).toBeVisible();
  await expect(page.getByText(/Datos del/)).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(3);

  await page.getByRole('button', { name: 'Barrios' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(10);
  const homes = page.getByRole('columnheader', { name: 'Casas' });
  await homes.getByRole('button').click();
  await homes.getByRole('button').click();
  await expect(homes).toHaveAttribute('aria-sort', 'descending');
  const counts = (await page.locator('tbody td:nth-of-type(2)').allTextContents()).map(Number);
  expect(counts).toEqual([...counts].sort((a, b) => b - a));
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('keeps the menu where it is on the map', async ({ page }) => {
  const menu = page.getByText('Menú');
  await page.goto('/');
  await expect(page.getByRole('combobox')).toBeVisible();
  const onMap = await menu.boundingBox();
  await page.goto('/tabla');
  expect(await menu.boundingBox()).toEqual(onMap);
});

test('fits a phone, menu and all', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto('/en/tabla?nivel=barrio');
  await expect(page.locator('tbody tr')).toHaveCount(10);
  await page.getByText('Menu', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Map' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
