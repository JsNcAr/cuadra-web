import { expect, test, type Page } from '@playwright/test';

/**
 * Pairs of drawn boxes that cover each other. With `still`, also cards or labels
 * under a control: during a pan they may slide beneath one for a moment.
 */
const collisions = (page: Page, still: boolean) =>
  page.evaluate((still) => {
    const boxes = (selector: string) =>
      [...document.querySelectorAll(selector)].map((element) => ({
        name: element.textContent,
        box: element.getBoundingClientRect(),
      }));
    const drawn = boxes('.label, .card');
    const controls = still ? boxes('.panel, .maplibregl-ctrl') : [];
    // Text boxes may touch by a pixel of rounding.
    const covers = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
    return {
      drawn: drawn.length,
      covered: drawn.flatMap((a, i) =>
        [...drawn.slice(i + 1), ...controls]
          .filter((b) => covers(a.box, b.box))
          .map((b) => `${a.name} / ${b.name}`),
      ),
    };
  }, still);

for (const [width, height] of [
  [1280, 720],
  [2560, 1440],
] as const) {
  test(`labels never cover each other at ${width} px, moving or still`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('.label').first()).toBeVisible();
    const check = async (still = false) => {
      const found = await collisions(page, still);
      expect(found.covered).toEqual([]);
    };
    await check(true);

    // While dragging.
    await page.mouse.move(width / 2, height / 2);
    await page.mouse.down();
    for (let step = 1; step <= 12; step++) {
      await page.mouse.move(width / 2 + step * 25, height / 2 + step * 10);
      await check();
    }
    await page.mouse.up();
    await page.waitForTimeout(800);
    await check(true);

    // While zooming, down to the homes level.
    for (let press = 0; press < 4; press++) {
      await page.getByRole('button', { name: 'Acercar' }).click();
      for (let frame = 0; frame < 4; frame++) await check();
      await page.waitForTimeout(400);
      await check(true);
    }
  });
}

test('labels stay on their areas while the map moves', async ({ page }) => {
  await page.goto('/');
  const label = page.locator('.label', { hasText: 'Zona Norte' });
  await expect(label).toBeVisible();
  const before = await label.boundingBox();
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(700, 360, { steps: 5 });
  // Still held down: it has moved along.
  await expect
    .poll(async () => (await label.boundingBox())?.x)
    .toBeGreaterThan((before?.x ?? 0) + 40);
  await page.mouse.up();
});

test('goes back to the whole city', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.label').first()).toBeVisible();
  await page.getByRole('button', { name: 'Acercar' }).click({ clickCount: 3, delay: 300 });
  await page.getByRole('button', { name: 'Ver toda la ciudad' }).click();
  await expect(page.getByText('Localidades', { exact: true })).toBeVisible();
});

test('keeps the legend in full screen', async ({ page, browserName }) => {
  // CI runs Firefox on a virtual screen with no window manager to fill.
  test.skip(browserName === 'firefox' && !!process.env.CI);
  await page.goto('/');
  await expect(page.locator('.label').first()).toBeVisible();
  await page.getByRole('button', { name: 'Pantalla completa', exact: true }).click();
  await expect.poll(() => page.evaluate(() => document.fullscreenElement?.className)).toBe('stage');
  await expect(page.getByRole('region', { name: /Arriendo/ })).toBeVisible();
  await expect(page.locator('.options')).toBeHidden();
  await page.getByRole('button', { name: 'Salir de pantalla completa' }).click();
  await expect(page.locator('.options')).toBeVisible();
});

test('a card names an area too small for its name, and zooms to it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Zona Pequeña del Este/ }).click();
  // Once the zoom has ended: barrios, not past them.
  await page.waitForTimeout(1500);
  await expect(page.getByText('Barrios', { exact: true })).toBeVisible();
});
