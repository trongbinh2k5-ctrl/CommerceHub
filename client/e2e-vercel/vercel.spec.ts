import { expect, test } from '@playwright/test';

test('the storefront opens while Render wakes and replaces previews with live products', async ({
  page,
}) => {
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/products?limit=24', async (route) => {
    await ready;
    await route.continue();
  });
  const featured = page.locator('#featured-products');
  const placeholders = featured.locator('.price-skeleton');
  const buyButtons = featured.locator('.product-buy-now-btn');
  const start = performance.now();
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(placeholders).toHaveCount(4);
    const elapsed = Math.round(performance.now() - start);
    console.log(`Four previews rendered in ${elapsed} ms with the catalog request held locally.`);
    await expect(buyButtons).toHaveCount(0);
    const images = featured.locator('.product-card img');
    await expect(images).toHaveCount(4);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  } finally {
    release();
  }
  await expect(placeholders).toHaveCount(0);
  await expect(buyButtons.first()).toBeVisible();
});
