import { expect, test } from '@playwright/test';

test('the storefront opens while Render wakes and replaces previews with live products', async ({
  page,
}) => {
  test.skip(process.env.TEST_VERCEL !== '1', 'Build with --mode vercel first');
  let release!: () => void;
  const ready = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/products?limit=24', async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto('/');
  await expect(page.locator('.price-skeleton')).toHaveCount(4);
  await expect(page.locator('#featured-products .product-buy-now-btn')).toHaveCount(0);
  await expect(page.locator('#featured-products img').first()).toHaveJSProperty('complete', true);
  release();
  await expect(page.locator('.price-skeleton')).toHaveCount(0);
  await expect(page.locator('#featured-products .product-buy-now-btn').first()).toBeVisible();
});
