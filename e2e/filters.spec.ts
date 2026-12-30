import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.locator('.count [role=status]');
const open = async (page: Page, path = '/') => {
  await page.goto(path);
  await expect(status(page)).toContainText('coincide');
};

test('counts what matches, and a copied address opens the same view', async ({ page, context }) => {
  await open(page);
  const all = await status(page).textContent();
  await page.getByRole('group', { name: 'Área mínima' }).first().waitFor();
  await page.getByRole('spinbutton', { name: 'Hasta' }).fill('3500000');
  await page.getByRole('spinbutton', { name: 'Hasta' }).press('Enter');
  await expect(status(page)).not.toHaveText(all ?? '');
  // Two presses, four times the city view: the barrio level.
  // The second once the first has ended, which the address shows.
  const zoomIn = page.getByRole('button', { name: 'Acercar' });
  await zoomIn.click();
  await expect(page).toHaveURL(/pos=/);
  const halfway = page.url();
  await zoomIn.click();
  await expect(page.getByText('Barrios', { exact: true })).toBeVisible();
  // The level shows during the zoom; the address to copy, once it has ended.
  await expect(page).not.toHaveURL(halfway);
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await page.getByRole('combobox', { name: 'Ordenar por' }).selectOption('area');
  await expect(page).toHaveURL(/max=3500000.*orden=area|orden=area.*max=3500000/);
  const found = await status(page).textContent();

  const copy = await context.newPage();
  await open(copy, page.url());
  await expect(status(copy)).toHaveText(found ?? '');
  await copy.getByRole('button', { name: 'Lista', exact: true }).click();
  await expect(copy.getByRole('combobox', { name: 'Ordenar por' })).toHaveValue('area');
  await expect(copy.getByText('Barrios', { exact: true })).toBeVisible();
  expect(new URL(copy.url()).search).toBe(new URL(page.url()).search);
});

test('applies a budget from the slider', async ({ page }) => {
  await open(page);
  await page.getByRole('slider').press('Home');
  await expect(page).toHaveURL(/max=\d+/);
  await expect(page.getByRole('spinbutton', { name: 'Hasta' })).not.toHaveValue('');
  // The amount follows the thumb, before the pause that applies it.
  const before = page.url();
  await page.getByRole('slider').press('ArrowRight');
  await expect(page.getByRole('group', { name: /Presupuesto mensual: ≤ \$/ })).toBeVisible();
  await expect(page).not.toHaveURL(before);
  await page.getByRole('slider').press('End');
  await expect(page).not.toHaveURL(/max=/);
});

test('keeps the position when a filter changes', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Acercar' }).click();
  await expect(page).toHaveURL(/pos=/);
  const before = new URL(page.url()).searchParams.get('pos');
  await page.getByRole('group', { name: 'Estrato' }).getByRole('button', { name: '3' }).click();
  await expect(page).toHaveURL(/estrato=3/);
  expect(new URL(page.url()).searchParams.get('pos')).toBe(before);
});

test('finds a barrio by part of its name', async ({ page }) => {
  await open(page);
  const box = page.getByRole('combobox', { name: 'Buscar barrio o localidad' });
  await box.fill('rrio 2');
  await page.getByRole('option', { name: /^Barrio 2 / }).click();
  await expect(status(page)).toHaveText('12 casas coinciden');
  // The map moves to it.
  await expect(page.getByText('Barrios', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/pos=/);
  await page.getByRole('button', { name: /Quitar Barrio 2/ }).click();
  await expect(status(page)).not.toHaveText('12 casas coinciden');
});

test('is accessible with the list open, and leaves the map most of the window', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await open(page, '/?max=5000000');
  await expect(page.getByRole('region', { name: /caben/ })).toBeVisible();
  const stage = await page.locator('.stage').boundingBox();
  expect(((stage?.width ?? 0) * (stage?.height ?? 0)) / (1280 * 720)).toBeGreaterThan(0.7);
  // Room is left for the attribution line, which shares the bottom edge.
  const legend = await page.locator('.legend').boundingBox();
  expect(legend?.width).toBeLessThanOrEqual((stage?.width ?? 0) - 280);
  await page.getByText('Más filtros').click();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await expect(page.locator('.list li strong').first()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('works as a sheet on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await open(page);
  await expect(page.getByRole('button', { name: 'Lista', exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Subir el panel' }).click();
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await expect(page.locator('.list li strong').first()).toBeVisible();
  // Full height hides the map; it comes back as it was.
  await page.getByRole('button', { name: 'Subir el panel' }).click();
  await expect(page.locator('canvas')).toBeHidden();
  await page.getByRole('button', { name: 'Bajar el panel' }).click();
  await expect(page.locator('.label').first()).toBeVisible();
  await page.getByRole('button', { name: 'Bajar el panel' }).click();
  // A tap on an area names it instead of zooming.
  const canvas = await page.locator('canvas').boundingBox();
  if (!canvas) throw new Error('no map');
  await expect(async () => {
    await page.mouse.click(canvas.x + canvas.width / 2, canvas.y + canvas.height * 0.45);
    await expect(page.getByRole('heading', { name: /Zona/ })).toBeVisible({ timeout: 500 });
  }).toPass();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('reaches the homes level without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    // The fixtures have no base map.
    if (message.type() === 'error' && !message.location().url.includes('/basemap/')) {
      errors.push(`${message.text()} ${message.location().url}`);
    }
  });
  await open(page);
  await page.getByRole('button', { name: 'Acercar' }).click({ clickCount: 4, delay: 400 });
  await expect(page.getByText('Casas', { exact: true })).toBeVisible();
  await expect(page.locator('.label')).toHaveCount(0);
  expect(errors).toEqual([]);
});
