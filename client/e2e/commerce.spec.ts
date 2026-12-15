import { test, expect } from '@playwright/test';

test('catalog, real checkout, account isolation, admin management and mobile layout', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(
    page.getByRole('heading', { name: 'Chọn thiết bị. Nâng trải nghiệm.' }),
  ).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(8);
  await page.locator('.product-card').last().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page
        .locator('.product-card img')
        .evaluateAll((images) => images.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'qa/home-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.screenshot({ path: 'qa/home-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.locator('.hero-copy').getByRole('link', { name: 'Xem thiết bị', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(8);
  await page.getByRole('button', { name: 'Âm thanh', exact: true }).click();
  await expect(page.locator('.product-card')).toHaveCount(2);
  await page.getByRole('link', { name: 'Tai nghe Studio 01', exact: true }).click();
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await expect(page).toHaveURL(/login/);
  await page.getByLabel('Email', { exact: true }).fill('customer@demo.local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCommerce!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Tai nghe Studio 01', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).click();
  await expect(page.getByRole('status')).toContainText('Đã thêm thiết bị');
  await page.getByRole('link', { name: /Giỏ hàng, 1 sản phẩm/ }).click();
  await expect(page.locator('.cart-row')).toHaveCount(1);
  await page.getByRole('link', { name: 'Tiến hành đặt hàng' }).click();
  await page.getByRole('button', { name: 'Thêm địa chỉ' }).click();
  await page.getByLabel('Người nhận', { exact: true }).fill('QA Người nhận');
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567');
  await page.getByLabel('Tỉnh / Thành phố', { exact: true }).fill('TP Hồ Chí Minh');
  await page.getByLabel('Phường / Xã', { exact: true }).fill('Bến Thành');
  await page.getByLabel('Số nhà, đường, địa chỉ chi tiết', { exact: true }).fill('123 Đường QA');
  await page.getByRole('button', { name: 'Lưu địa chỉ' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('input[name="address"]')).toBeChecked();
  await page.getByRole('button', { name: 'Xác nhận đặt hàng' }).click();
  await expect(page).toHaveURL(/orders\/[a-f0-9]+$/);
  await expect(page.locator('.success-note')).toContainText('Đặt hàng thành công');
  const orderUrl = page.url();
  await page.screenshot({ path: 'qa/order-desktop.png', fullPage: true });
  await page.getByRole('link', { name: 'Đơn hàng của tôi', exact: true }).last().click();
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  await page
    .locator('#customer-menu')
    .getByRole('button', { name: 'Đăng xuất', exact: true })
    .click();
  await page.getByLabel('Email', { exact: true }).fill('admin@demo.local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCommerce!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await page.getByRole('link', { name: 'Đến quản trị' }).click();
  await expect(page.getByRole('heading', { name: 'Một góc nhìn rõ ràng.' })).toBeVisible();
  await page.screenshot({ path: 'qa/admin-desktop.png', fullPage: true });
  await page.locator('.admin-sidebar').getByRole('link', { name: 'Thiết bị', exact: true }).click();
  await expect(page.locator('tbody tr')).toHaveCount(8);
  await page.getByRole('button', { name: 'Thêm mới' }).click();
  await page.getByLabel('Tên thiết bị', { exact: true }).fill('QA Thiết bị mới');
  await page.getByLabel('Mã SKU', { exact: true }).fill('QA-FRONTEND-NEW');
  await page.getByLabel('Giá bán (VND)', { exact: true }).fill('123000');
  await page.getByLabel('URL ảnh', { exact: false }).fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid product image URL');
  await page.getByLabel('URL ảnh', { exact: false }).fill('/images/hero-headphones.png');
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('tbody tr')).toHaveCount(9);
  await page.locator('.admin-sidebar').getByRole('link', { name: 'Đơn hàng', exact: true }).click();
  await expect
    .poll(() =>
      page
        .locator('.page-content')
        .evaluate(
          (element) =>
            element.getAnimations().filter((animation) => animation.playState === 'running').length,
        ),
    )
    .toBe(0);
  await page
    .getByRole('row')
    .filter({ hasText: orderUrl.split('/').at(-1)!.slice(-8) })
    .getByRole('button', { name: 'Duyệt đơn', exact: true })
    .click();
  await expect(page.getByRole('dialog')).toContainText('Tiền mặt khi nhận hàng (COD)');
  await page.getByRole('button', { name: 'Xác nhận đơn hàng', exact: true }).click();
  await page.getByRole('button', { name: 'Đồng ý xác nhận', exact: true }).click();
  await expect(page.getByRole('dialog').getByText('Đã xác nhận', { exact: true })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click();
  await expect(page.locator('tbody')).toContainText('Đã xác nhận');
  await page
    .locator('.admin-sidebar')
    .getByRole('link', { name: 'Vận chuyển', exact: true })
    .click();
  await page.getByRole('button', { name: 'Thêm mới' }).click();
  await page
    .getByLabel('ID đơn hàng đã xác nhận', { exact: true })
    .fill(orderUrl.split('/').at(-1)!);
  await page.getByLabel('Đơn vị vận chuyển', { exact: true }).fill('QA Delivery');
  await page.getByLabel('Mã vận đơn', { exact: false }).fill('QA-FRONTEND-001');
  await page.getByLabel('Chi phí vận chuyển', { exact: false }).fill('30000');
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  for (const status of ['PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
    await page.getByRole('button', { name: 'Cập nhật', exact: true }).click();
    await page
      .getByRole('combobox', { name: 'Trạng thái tiếp theo', exact: true })
      .selectOption(status);
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await expect(page.locator('tbody')).toContainText('Đã giao');
  await page.locator('.admin-sidebar').getByRole('link', { name: 'Đơn hàng', exact: true }).click();
  await page
    .getByRole('row')
    .filter({ hasText: orderUrl.split('/').at(-1)!.slice(-8) })
    .getByRole('button', { name: 'Duyệt đơn', exact: true })
    .click();
  await page.getByRole('button', { name: 'Xác nhận đã thu tiền COD', exact: true }).click();
  await page.getByRole('button', { name: 'Đồng ý xác nhận', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Đã thanh toán');
  await page.getByRole('dialog').getByRole('button', { name: 'Đóng', exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.product-card')).toHaveCount(8);
  await page.locator('.product-card').last().scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page
        .locator('.product-card img')
        .evaluateAll((images) => images.every((img) => (img as HTMLImageElement).naturalWidth > 0)),
    )
    .toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.screenshot({ path: 'qa/home-mobile-after-management.png', fullPage: true });
  await page.goto('/products');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.goto(orderUrl);
  // The HttpOnly refresh cookie restores the admin session across reloads.
  await expect(
    page.getByText('Chức năng này dành cho tài khoản khách hàng.', { exact: true }),
  ).toBeVisible();
  await page.goto('/account');
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  await page
    .locator('#customer-menu')
    .getByRole('button', { name: 'Đăng xuất', exact: true })
    .click();
  await page.goto(new URL(orderUrl).pathname);
  await expect(page).toHaveURL(/login/);
  await expect(page.getByLabel('Email', { exact: true })).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill('customer@demo.local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCommerce!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Viết đánh giá' })).toBeVisible();
  await page.getByRole('button', { name: 'Viết đánh giá' }).click();
  await page.getByLabel('Tiêu đề', { exact: true }).fill('Thiết bị rất phù hợp');
  await page
    .getByLabel('Cảm nhận của bạn', { exact: true })
    .fill('Đã nhận hàng, trải nghiệm đáp ứng đúng nhu cầu của mình.');
  await page.getByRole('button', { name: 'Gửi đánh giá', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Đơn hàng của tôi', exact: true }).last().click();
  await page
    .getByRole('button', { name: 'Đánh giá của tôi', exact: true })
    .scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Đánh giá của tôi', exact: true }).click();
  await page.getByRole('button', { name: 'Sửa đánh giá', exact: true }).click();
  await page.getByLabel('Tiêu đề', { exact: true }).fill('Trải nghiệm sau khi sử dụng');
  await page.getByRole('button', { name: 'Lưu đánh giá', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Trải nghiệm sau khi sử dụng', exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test('staff access excludes the admin-only dashboard', async ({ page }) => {
  await page.goto('/admin/overview');
  await page.getByLabel('Email', { exact: true }).fill('staff@demo.local');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('DemoCommerce!2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/admin\/orders/);
  await expect(
    page.locator('.admin-sidebar').getByRole('link', { name: 'Tổng quan', exact: true }),
  ).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Đơn hàng.', exact: true })).toBeVisible();
});

test('API errors stay visible, filters and empty state work without fake products', async ({
  page,
}) => {
  await page.goto('/products?search=no-such-device-qa');
  await expect(page.getByRole('heading', { name: 'Chưa có nội dung ở đây.' })).toBeVisible();
  await page.route('**/api/products?*', (r) =>
    r.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({ message: 'QA API unavailable' }),
    }),
  );
  await page.goto('/products');
  await expect(page.getByRole('alert')).toContainText('QA API unavailable');
  await expect(page.locator('.product-card')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
});
