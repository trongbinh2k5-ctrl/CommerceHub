import type { Field } from './types';

export function resourceFields(
  categoryOptions: { value: string; label: string }[],
): Record<string, Field[]> {
  return {
    products: [
      { name: 'name', label: 'Tên thiết bị' },
      { name: 'sku', label: 'Mã SKU' },
      { name: 'price', label: 'Giá bán (VND)', type: 'number' },
      { name: 'categoryId', label: 'Danh mục', options: categoryOptions, optional: true },
      { name: 'imageUrl', label: 'URL ảnh (HTTPS hoặc /images/...)', optional: true },
      { name: 'description', label: 'Mô tả', type: 'textarea', optional: true },
      { name: 'brand', label: 'Thương hiệu', optional: true, maxLength: 160 },
      { name: 'modelName', label: 'Mã model đầy đủ', optional: true, maxLength: 160 },
      { name: 'condition', label: 'Tình trạng hàng', optional: true, maxLength: 160 },
      { name: 'origin', label: 'Xuất xứ', optional: true, maxLength: 160 },
      {
        name: 'warrantyText',
        label: 'Thông tin bảo hành',
        type: 'textarea',
        optional: true,
        maxLength: 2000,
      },
      {
        name: 'bundle',
        label: 'Phụ kiện đi kèm',
        type: 'textarea',
        optional: true,
        maxLength: 2000,
      },
      {
        name: 'specifications',
        label: 'Thông số kỹ thuật (mỗi dòng Tên: Giá trị)',
        type: 'specs',
        optional: true,
      },
      {
        name: 'gallery',
        label: 'Bộ ảnh bổ sung (mỗi dòng một URL)',
        type: 'images',
        optional: true,
      },
      { name: 'variantGroup', label: 'Mã nhóm các SKU cùng dòng', optional: true, maxLength: 160 },
      {
        name: 'variantLabel',
        label: 'Tên phiên bản (RAM/SSD/màu thực tế)',
        optional: true,
        maxLength: 160,
      },
    ],
    categories: [
      { name: 'name', label: 'Tên danh mục' },
      { name: 'description', label: 'Mô tả', optional: true },
    ],
    shipping: [
      {
        name: 'orderId',
        label: 'ID đơn hàng đã xác nhận',
        maxLength: 24,
        pattern: '[a-fA-F0-9]{24}',
      },
      { name: 'carrier', label: 'Đơn vị vận chuyển', minLength: 2, maxLength: 80 },
      {
        name: 'trackingCode',
        label: 'Mã vận đơn (6–40 ký tự in hoa)',
        minLength: 6,
        maxLength: 40,
        pattern: '[A-Z0-9][A-Z0-9_\\-]{5,39}',
      },
      { name: 'carrierFee', label: 'Chi phí vận chuyển nội bộ (VND)', type: 'number' },
    ],
    coupons: [
      { name: 'code', label: 'Mã giảm giá', maxLength: 64, pattern: '[A-Za-z0-9_\\-]{1,64}' },
      {
        name: 'type',
        label: 'Loại',
        options: [
          { value: 'FIXED', label: 'Số tiền cố định' },
          { value: 'PERCENT', label: 'Phần trăm' },
        ],
      },
      { name: 'value', label: 'Giá trị giảm', type: 'number', min: 1 },
      { name: 'minSubtotal', label: 'Đơn tối thiểu (VND)', type: 'number' },
      { name: 'maxUses', label: 'Tổng lượt sử dụng', type: 'number', min: 1 },
      { name: 'startsAt', label: 'Bắt đầu', type: 'datetime-local' },
      { name: 'expiresAt', label: 'Kết thúc', type: 'datetime-local' },
    ],
  };
}
