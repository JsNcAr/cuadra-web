import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** An invented answer of the API for any advert of the fixtures. */
const listing = (id: string) => ({
  listing_id: id,
  url: 'https://www.fincaraiz.com.co/apartamento-inventado/X',
  sale_price_cop: null,
  rent_price_cop: 2_000_000,
  admin_fee_cop: 200_000,
  area_m2: 50,
  bedrooms: 2,
  bathrooms: null,
  parking_spaces: 1,
  stratum: 3,
  address: 'Calle Inventada 1',
  latitude: 4.66,
  longitude: -74.09,
  geo_precision: 'approximate',
  barrio_code: '001',
  barrio: 'BARRIO 1',
  localidad: 'ZONA NORTE',
  amenities: ['elevator'],
  nearby: { park: { name: 'PARQUE INVENTADO', distance_m: 120 } },
  is_active: true,
  quality_flags: [],
  data_conflicts: ['stratum'],
  price_history: [{ operation: 'rent', observed_at: '2027-01-02T00:00:00Z', price_cop: 2_000_000 }],
});

async function api(page: Page, status = 200) {
  await page.route('**/api/v1/**', (route) => {
    const url = new URL(route.request().url());
    if (status !== 200) return route.fulfill({ status, json: { detail: 'no' } });
    if (url.pathname.endsWith('/market')) {
      const usual = { p25_price_m2_cop: 30_000, median_price_m2_cop: 35_000 };
      return route.fulfill({
        json: { data: [{ stratum: 3, ...usual, p75_price_m2_cop: 45_000, status: 'ok' }] },
      });
    }
    if (url.pathname.endsWith('/listings')) {
      return route.fulfill({ json: { data: [listing('rent-0')] } });
    }
    return route.fulfill({ json: { data: listing(url.pathname.split('/').at(-1) ?? '') } });
  });
}

const panel = (page: Page) => page.getByRole('complementary', { name: 'Casa' });

async function openFirst(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Lista', exact: true }).click();
  await page.locator('.list li button').first().click();
}

test('opens a home from the list, with its portal links and details', async ({ page }) => {
  await api(page);
  await openFirst(page);
  const home = panel(page);
  await expect(home.getByRole('link', { name: /Ver anuncio en/ }).first()).toBeVisible();
  await expect(home.getByText('Incluye $200.000 de administración')).toBeVisible();
  await expect(home.getByText('Por encima de lo usual')).toBeHidden();
  await expect(home.getByText('Dentro de lo usual')).toBeVisible();
  await expect(home.getByText(/no concuerdan en: estrato/)).toBeVisible();
  await expect(home.getByText('sin informar')).toBeVisible();
  await expect(page).toHaveURL(/casa=rent-\d+/);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  // The address opens the same home.
  await page.reload();
  await expect(home.getByText('Calle Inventada 1')).toBeVisible();
  await home.getByRole('link', { name: 'Abrir en una página' }).click();
  await expect(page).toHaveURL(/\/aviso\/rent-\d+/);
  await expect(page.getByText('Calle Inventada 1')).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.getByRole('link', { name: 'Ver en el mapa' }).click();
  await expect(panel(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
});

test('keeps the portal links with the API stopped', async ({ page }) => {
  await api(page, 502);
  await openFirst(page);
  const home = panel(page);
  await expect(home.getByRole('alert')).toContainText('No pudimos cargar los detalles');
  await expect(home.getByRole('link', { name: /Ver anuncio en/ }).first()).toBeVisible();
});

test('opens a pasted portal link', async ({ page }) => {
  await api(page);
  await page.goto('/');
  const box = page.getByRole('combobox', { name: 'Buscar barrio o localidad' });
  await box.fill('https://www.fincaraiz.com.co/apartamento-inventado/RENT0');
  await page.getByRole('button', { name: 'Abrir este aviso' }).click();
  await expect(panel(page).getByText('Calle Inventada 1')).toBeVisible();
  await expect(page).toHaveURL(/casa=rent-0/);
});

test('fits a phone', async ({ page }) => {
  await api(page);
  await page.setViewportSize({ width: 360, height: 700 });
  await page.goto('/?casa=rent-0&fila=0');
  await expect(panel(page).getByText('Calle Inventada 1')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await panel(page).getByRole('button', { name: 'Cerrar' }).click();
  await expect(panel(page)).toBeHidden();
});
