/** Loading, empty, failed, rate limited and removed each say so (NWR-09, NWR-10, NWR-14). */
import { expect, test, type Page } from '@playwright/test';

const down = (page: Page, pattern: string, status = 502) =>
  page.route(pattern, (route) => route.fulfill({ status, body: '' }));

test('says the prices are loading, then that they failed, and tries again', async ({ page }) => {
  let fail = true;
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/files/latest.json', async (route) => {
    await held;
    await (fail ? route.fulfill({ status: 503, body: '' }) : route.continue());
  });
  await page.goto('/');
  await expect(page.locator('.stage').getByRole('status').first()).toHaveText('Cargando precios…');
  release();
  const alert = page.getByRole('alert').filter({ hasText: 'No pudimos cargar los precios.' });
  await expect(alert).toBeVisible();
  fail = false;
  await alert.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.locator('.label').first()).toBeAttached();
});

test('says so when nothing matches', async ({ page }) => {
  await page.goto('/?max=1');
  await expect(page.getByText(/Ninguna casa coincide/)).toBeVisible();
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await expect(page.getByText(/No hay casas en esta vista/)).toBeVisible();
});

test('keeps the map and filters working with the API stopped', async ({ page }) => {
  await down(page, '**/api/**');
  await page.goto('/?hab=2');
  await expect(page.getByText(/casas? coinciden?/)).toBeVisible();
  await expect(page.locator('.label').first()).toBeAttached();
});

for (const [status, message] of [
  [429, 'Demasiadas consultas. Espera un minuto.'],
  [404, 'Este aviso ya no está publicado.'],
] as const) {
  test(`tells a ${status} from other failures`, async ({ page }) => {
    let asked = 0;
    await page.route('**/api/v1/listings/*', (route) => {
      asked += 1;
      return route.fulfill({ status, body: '' });
    });
    await page.goto('/aviso/rent-0');
    await expect(page.getByRole('alert')).toContainText(message);
    // Asking again would only make it worse.
    expect(asked).toBe(1);
  });
}

test('keeps the bar when the file of a page is gone', async ({ page }) => {
  await down(page, '**/assets/MethodPage-*.js', 404);
  await page.goto('/metodologia');
  await expect(page.getByRole('alert')).toContainText('No pudimos abrir esta página.');
  await expect(page.getByRole('link', { name: 'Cuadra' })).toBeVisible();
});

test('closes the menu with Escape, and the home back to where it was', async ({ page }) => {
  await down(page, '**/api/**');
  await page.goto('/');
  const menu = page.locator('.menu');
  await menu.locator('summary').click();
  await page.keyboard.press('Escape');
  await expect(menu).not.toHaveAttribute('open');
  await expect(menu.locator('summary')).toBeFocused();

  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  const first = page.locator('.list li button').first();
  await first.focus();
  await page.keyboard.press('Enter');
  const home = page.getByRole('complementary', { name: 'Casa' });
  // Focused once the panel is ready, its Escape key included.
  await expect(home.getByRole('heading', { name: 'Casa' })).toBeFocused();
  // The map goes to the home, and the list follows it.
  await expect(page).toHaveURL(/pos=/);
  await page.waitForTimeout(1000);
  await page.keyboard.press('Escape');
  await expect(home).toBeHidden();
  // The same row, or the map if the list moved on.
  await expect(page.locator('.list li button:focus, .maplibregl-canvas:focus')).toHaveCount(1);
});

test('stays closed when closed while its identifier was still loading', async ({ page }) => {
  await down(page, '**/api/**');
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/links_rent_*.json', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/?fila=0');
  const home = page.getByRole('complementary', { name: 'Casa' });
  await home.getByRole('button', { name: 'Cerrar' }).click();
  release();
  await page.waitForTimeout(1000);
  await expect(home).toBeHidden();
  expect(page.url()).not.toContain('casa=');
});

test('keeps the menu on screen on narrow phones', async ({ page }) => {
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 700 });
    for (const path of ['/', '/tabla', '/datos']) {
      await page.goto(path);
      await page.locator('.menu summary').click();
      await expect(page.locator('.menu nav')).toBeInViewport({ ratio: 1 });
    }
  }
});
