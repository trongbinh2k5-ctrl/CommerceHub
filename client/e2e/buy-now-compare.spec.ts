import { test, expect } from '@playwright/test';

test('Mua ngay works across guest, customer, and admin without overlay blocking, and Compare works cleanly', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  // Compare dock opens cleanly on Catalog without overlap with Chat launcher, and outside specs + brand cards render
  await page.goto('/products');
  await expect(page.locator('.product-card').first()).toBeVisible();
  await expect(page.locator('.product-spec-list li').first()).toBeVisible();
  await expect(page.locator('.filter-brand-grid button').first()).toBeVisible();
  await page.locator('.compare-toggle-btn').nth(0).click();
  await page.locator('.compare-toggle-btn').nth(1).click();
  await expect(page.locator('.compare-dock')).toBeVisible();
  const compareBtn = page.locator('.compare-dock-actions .button');
  await expect(compareBtn).toBeEnabled();
  const cmpClickable = await compareBtn.evaluate((btn) => {
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return btn === el || btn.contains(el);
  });
  expect(cmpClickable).toBe(true);
  await compareBtn.click();
  await expect(page.getByRole('dialog', { name: 'So sánh thiết bị' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Xóa danh sách so sánh', exact: true }).click();

  // Guest clicks Mua ngay on Home -> Login with notice -> automatically adds item & opens Checkout
  await page.goto('/');
  await expect(page.locator('.home-brand-card').first()).toBeVisible();
  const firstBuyBtn = page.locator('.product-buy-now-btn').first();
  await firstBuyBtn.scrollIntoViewIfNeeded();
  const buyClickable = await firstBuyBtn.evaluate((btn) => {
    const r = btn.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return btn === el || btn.contains(el);
  });
  expect(buyClickable).toBe(true);
  await firstBuyBtn.click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('.auth-form')).toContainText('Mua ngay');

  const email = `qa-buynow-${Date.now()}@test.local`;
  expect(
    (
      await page.request.post('/api/auth/register', {
        data: { fullName: 'QA BuyNow', email, password: 'DemoCommerce!2026' },
      })
    ).status(),
  ).toBe(201);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCommerce!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.locator('.summary')).toBeVisible();

  // Signed-in customer clicks Mua ngay on ProductDetail -> navigates to Checkout
  await page.goto('/products');
  await page.locator('.product-card .product-visual').first().click();
  await expect(page.locator('.buy-now-primary')).toBeEnabled();
  await page.locator('.buy-now-primary').click();
  await expect(page).toHaveURL(/\/checkout$/);

  // Signed-in admin sees clear guidance and clickable button toast (not silent disabled button)
  await page.goto('/account');
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill('admin@demo.local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCommerce!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).not.toHaveURL(/login/);

  await page.goto('/products');
  await page.locator('.product-card .product-visual').first().click();
  await expect(page.locator('.buy-now-primary')).toBeEnabled();
  await expect(page.locator('.role-buy-note')).toBeVisible();
  await page.locator('.buy-now-primary').click();
  await expect(page.locator('.toast')).toContainText('tài khoản khách hàng');

  // Mobile 320px & 390px keep 0 horizontal overflow
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.locator('.product-card').first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await page.goto('/products');
    await expect(page.locator('.product-card').first()).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
});
