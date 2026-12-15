import 'dotenv/config';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { Product } from '../modules/products/product.model';
import { Category } from '../modules/categories/category.model';
import { Coupon } from '../modules/coupons/coupon.model';
import { parseProductDetails } from '../modules/products/product-details';
import { isValidProductImage } from '../modules/products/product-image';

type Spec = { label: string; value: string };

const EXISTING_SPECS_ENRICHMENTS: {
  sku: string;
  modelName: string;
  condition: string;
  warrantyText: string;
  origin: string;
  specifications: Spec[];
}[] = [
  {
    sku: 'SKU-NOCAT-1792672305504',
    modelName: 'Vivobook 15 X1504',
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng ASUS Việt Nam',
    origin: 'Chính hãng ASUS Việt Nam',
    specifications: [
      { label: 'CPU', value: 'Intel Core i5-1335U (10 nhân, 12 luồng)' },
      { label: 'RAM', value: '16GB DDR4' },
      { label: 'Ổ cứng', value: '512GB SSD M.2 NVMe PCIe 4.0' },
      { label: 'Màn hình', value: '15.6 inch Full HD IPS · Chống chói' },
      { label: 'Trọng lượng', value: '1.7 kg' },
      {
        label: 'Nguồn thông tin',
        value: 'https://www.asus.com/laptops/for-home/vivobook/asus-vivobook-15-x1504/',
      },
    ],
  },
  {
    sku: 'SKU-ROG-1792672305504',
    modelName: 'ROG Strix G16 (2024) G614',
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng ASUS Việt Nam',
    origin: 'Chính hãng ASUS Việt Nam',
    specifications: [
      { label: 'CPU', value: 'Intel Core i9-14900HX (24 nhân, 32 luồng)' },
      { label: 'Card đồ họa', value: 'NVIDIA GeForce RTX 4060 8GB' },
      { label: 'RAM', value: '16GB DDR5 5600MHz' },
      { label: 'Ổ cứng', value: '1TB SSD M.2 NVMe PCIe 4.0' },
      { label: 'Màn hình', value: '16 inch QHD+ 240Hz · 100% DCI-P3' },
      {
        label: 'Nguồn thông tin',
        value: 'https://rog.asus.com/laptops/rog-strix/rog-strix-g16-2024/',
      },
    ],
  },
  {
    sku: 'LAP-TEST-001',
    modelName: 'TUF Gaming F15 (2023) FX507',
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng ASUS Việt Nam',
    origin: 'Chính hãng ASUS Việt Nam',
    specifications: [
      { label: 'CPU', value: 'Intel Core i5-12500H (12 nhân, 16 luồng)' },
      { label: 'Card đồ họa', value: 'NVIDIA GeForce RTX 3050 4GB' },
      { label: 'RAM', value: '16GB DDR4 3200MHz' },
      { label: 'Ổ cứng', value: '512GB SSD M.2 NVMe PCIe' },
      { label: 'Màn hình', value: '15.6 inch FHD IPS 144Hz' },
      { label: 'Độ bền', value: 'Chuẩn quân đội MIL-STD-810H' },
      {
        label: 'Nguồn thông tin',
        value: 'https://www.asus.com/laptops/for-gaming/tuf-gaming/asus-tuf-gaming-f15-2023/',
      },
    ],
  },
  {
    sku: 'CPU-INTEL-I5-14600K',
    modelName: 'Intel Core i5-14600K (BX8071514600K)',
    condition: 'Mới 100%, Fullbox',
    warrantyText: '36 tháng chính hãng Intel',
    origin: 'Chính hãng Intel',
    specifications: [
      { label: 'Socket', value: 'LGA 1700 (Series 600 / 700)' },
      { label: 'Nhân / Luồng', value: '14 nhân (6P + 8E) · 20 luồng' },
      { label: 'Xung nhịp', value: '3.5 GHz · Turbo tối đa 5.3 GHz' },
      { label: 'Bộ nhớ đệm', value: '24MB Intel Smart Cache' },
      { label: 'TDP', value: '125W (Turbo tối đa 181W)' },
      {
        label: 'Nguồn thông tin',
        value: 'https://www.intel.com/content/www/us/en/products/sku/236799/',
      },
    ],
  },
];

const PRICING_STOCK_FILLS: {
  sku: string;
  price: number;
  stock: number;
  warrantyText: string;
  origin: string;
  condition: string;
}[] = [
  {
    sku: 'CH-APPLE-MBA-M5-13-16-512',
    price: 28990000,
    stock: 15,
    warrantyText: '12 tháng chính hãng Apple Việt Nam',
    origin: 'Chính hãng Apple Việt Nam',
    condition: 'Mới 100%, nguyên seal',
  },
  {
    sku: 'CH-APPLE-MBA-M5-15-16-512',
    price: 34490000,
    stock: 12,
    warrantyText: '12 tháng chính hãng Apple Việt Nam',
    origin: 'Chính hãng Apple Việt Nam',
    condition: 'Mới 100%, nguyên seal',
  },
  {
    sku: 'CH-SAM-LS27CG552EEXXV',
    price: 4590000,
    stock: 20,
    warrantyText: '24 tháng chính hãng Samsung Vina',
    origin: 'Chính hãng Samsung Vina',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-SAM-LS27DG502EEXXV',
    price: 5290000,
    stock: 18,
    warrantyText: '24 tháng chính hãng Samsung Vina',
    origin: 'Chính hãng Samsung Vina',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-LOG-920-011563',
    price: 2490000,
    stock: 25,
    warrantyText: '12 tháng chính hãng Logitech',
    origin: 'Chính hãng Logitech',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-LOG-920-010505',
    price: 2290000,
    stock: 25,
    warrantyText: '12 tháng chính hãng Logitech',
    origin: 'Chính hãng Logitech',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-LOG-MX-MASTER-3S-GRAPHITE',
    price: 2290000,
    stock: 30,
    warrantyText: '12 tháng chính hãng Logitech',
    origin: 'Chính hãng Logitech',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-LOG-G502-HERO-BLACK',
    price: 1090000,
    stock: 35,
    warrantyText: '24 tháng chính hãng Logitech',
    origin: 'Chính hãng Logitech',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-SONY-WH1000XM5-B',
    price: 7990000,
    stock: 16,
    warrantyText: '12 tháng chính hãng Sony Việt Nam',
    origin: 'Chính hãng Sony Việt Nam',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-SONY-WFC710N-GLASS-BLUE',
    price: 1990000,
    stock: 24,
    warrantyText: '12 tháng chính hãng Sony Việt Nam',
    origin: 'Chính hãng Sony Việt Nam',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-SAM-MZ-V9P1T0BW',
    price: 3490000,
    stock: 28,
    warrantyText: '60 tháng chính hãng Samsung',
    origin: 'Chính hãng Samsung',
    condition: 'Mới 100%, nguyên hộp',
  },
  {
    sku: 'CH-SAM-MU-PE1T0S-WW',
    price: 2490000,
    stock: 22,
    warrantyText: '36 tháng chính hãng Samsung',
    origin: 'Chính hãng Samsung',
    condition: 'Mới 100%, nguyên hộp',
  },
];

const NEW_PRODUCTS = [
  {
    sku: 'CH-HP-250R-G10-C5',
    name: 'Laptop HP 250R G10 · Core 5 120U / 16GB / 512GB',
    brand: 'HP',
    modelName: 'HP 250R G10 (C3SH7AT)',
    categorySlug: 'laptop-van-phong',
    price: 15490000,
    stock: 20,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '12 tháng chính hãng HP Việt Nam',
    origin: 'Chính hãng HP Việt Nam',
    bundle: 'Sạc HP 45W chính hãng, hướng dẫn sử dụng',
    description:
      'Laptop doanh nghiệp & văn phòng bền bỉ với vi xử lý Intel Core 5-120U 10 nhân 12 luồng, RAM 16GB, SSD 512GB NVMe và nút gạt bảo mật camera.',
    imageUrl: '/images/catalog-2026-11/hp-250r-g10.png',
    gallery: ['/images/catalog-2026-11/hp-250r-g10.png'],
    specifications: [
      { label: 'CPU', value: 'Intel Core 5-120U (10 nhân, tối đa 5.0GHz)' },
      { label: 'RAM', value: '16GB DDR4' },
      { label: 'Ổ cứng', value: '512GB SSD M.2 NVMe PCIe' },
      { label: 'Màn hình', value: '15.6 inch FHD (1920x1080) IPS 300 nit' },
      { label: 'Trọng lượng', value: '1.59 kg' },
      { label: 'Hệ điều hành', value: 'Windows 11 Home bản quyền' },
      { label: 'Nguồn thông tin', value: 'https://www.hp.com/vn-en/products/laptops/' },
    ],
  },
  {
    sku: 'CH-DELL-INSP-3530-I5',
    name: 'Laptop Dell Inspiron 15 3530 · Core i5-1334U / 16GB / 512GB',
    brand: 'Dell',
    modelName: 'Inspiron 15 3530',
    categorySlug: 'laptop-van-phong',
    price: 18490000,
    stock: 18,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '12 tháng chính hãng Dell Việt Nam',
    origin: 'Chính hãng Dell Việt Nam',
    bundle: 'Sạc 65W, Windows 11 Home',
    description:
      'Laptop văn phòng Dell ổn định, sở hữu màn hình 15.6 inch Full HD tần số quét 120Hz mượt mà cùng bàn phím full-size có phím số.',
    imageUrl: '/images/catalog-2026-11/dell-inspiron-3530.png',
    gallery: ['/images/catalog-2026-11/dell-inspiron-3530.png'],
    specifications: [
      { label: 'CPU', value: 'Intel Core i5-1334U (10 nhân, 12 luồng)' },
      { label: 'RAM', value: '16GB DDR4 (2 khe nâng cấp)' },
      { label: 'Ổ cứng', value: '512GB SSD M.2 NVMe PCIe' },
      { label: 'Màn hình', value: '15.6 inch FHD WVA 120Hz chống chói' },
      { label: 'Trọng lượng', value: '1.66 kg' },
      { label: 'Nguồn thông tin', value: 'https://www.dell.com/vi-vn/shop/laptops/' },
    ],
  },
  {
    sku: 'CH-LENOVO-SLIM3-15IRH8',
    name: 'Laptop Lenovo IdeaPad Slim 3 15IRH8 · i5-13420H / 16GB / 512GB',
    brand: 'Lenovo',
    modelName: 'IdeaPad Slim 3 15IRH8',
    categorySlug: 'laptop-van-phong',
    price: 16990000,
    stock: 16,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng Lenovo Việt Nam',
    origin: 'Chính hãng Lenovo Việt Nam',
    bundle: 'Sạc nhanh Rapid Charge 65W',
    description:
      'Mỏng nhẹ bền chuẩn quân đội với hiệu năng chip Intel dòng H mạnh mẽ, RAM LPDDR5 16GB và bảo hành chính hãng 24 tháng.',
    imageUrl: '/images/catalog-2026-11/lenovo-ideapad-slim-3.jpg',
    gallery: ['/images/catalog-2026-11/lenovo-ideapad-slim-3.jpg'],
    specifications: [
      { label: 'CPU', value: 'Intel Core i5-13420H (8 nhân, 12 luồng)' },
      { label: 'RAM', value: '16GB LPDDR5 4800MHz' },
      { label: 'Ổ cứng', value: '512GB SSD M.2 NVMe' },
      { label: 'Màn hình', value: '15.6 inch Full HD IPS chống chói' },
      { label: 'Độ bền', value: 'Chuẩn quân đội MIL-STD-810H' },
      { label: 'Nguồn thông tin', value: 'https://psref.lenovo.com/' },
    ],
  },
  {
    sku: 'CH-MSI-MOD15-B12MO',
    name: 'Laptop MSI Modern 15 B12MO · Core i5-1235U / 16GB / 512GB',
    brand: 'MSI',
    modelName: 'Modern 15 B12MO',
    categorySlug: 'laptop-van-phong',
    price: 13490000,
    stock: 22,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng MSI Việt Nam',
    origin: 'Chính hãng MSI Việt Nam',
    bundle: 'Sạc MSI 65W',
    description:
      'Laptop mỏng nhẹ chỉ 1.7 kg thiết kế bản lề mở phẳng 180 độ, đầy đủ cổng USB-C PD, HDMI 4K và Wi-Fi 6E tốc độ cao.',
    imageUrl: '/images/catalog-2026-11/msi-modern-15-b12m.webp',
    gallery: ['/images/catalog-2026-11/msi-modern-15-b12m.webp'],
    specifications: [
      { label: 'CPU', value: 'Intel Core i5-1235U (10 nhân, 12 luồng)' },
      { label: 'RAM', value: '16GB DDR4-3200' },
      { label: 'Ổ cứng', value: '512GB SSD NVMe PCIe' },
      { label: 'Màn hình', value: '15.6 inch Full HD IPS · Bản lề 180°' },
      { label: 'Kết nối', value: 'Wi-Fi 6E · USB-C PD · HDMI' },
      {
        label: 'Nguồn thông tin',
        value: 'https://www.msi.com/Business-Productivity/Modern-15-B12X/Specification',
      },
    ],
  },
  {
    sku: 'CH-ACER-ASP15-A15-51P',
    name: 'Laptop Acer Aspire 15 A15-51P · Core 5-120U / 16GB / 512GB',
    brand: 'Acer',
    modelName: 'Aspire 15 A15-51P',
    categorySlug: 'laptop-van-phong',
    price: 15990000,
    stock: 19,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '12 tháng bảo hành nhanh 3S1 Acer VN',
    origin: 'Chính hãng Acer Việt Nam',
    bundle: 'Sạc USB-C/AC Acer, hướng dẫn sử dụng',
    description:
      'Thế hệ Aspire 15 mới với vỏ kim loại thanh lịch, chip Intel Core 5 tối ưu công việc đa nhiệm và bảo hành nhanh 3S1.',
    imageUrl: '/images/catalog-2026-11/acer-aspire-15.webp',
    gallery: ['/images/catalog-2026-11/acer-aspire-15.webp'],
    specifications: [
      { label: 'CPU', value: 'Intel Core 5-120U (10 nhân, tối đa 5.0GHz)' },
      { label: 'RAM', value: '16GB LPDDR5' },
      { label: 'Ổ cứng', value: '512GB SSD M.2 NVMe PCIe Gen4' },
      { label: 'Màn hình', value: '15.6 inch FHD IPS Acer ComfyView' },
      { label: 'Kết nối', value: 'Wi-Fi 6E · Thunderbolt 4 · HDMI 2.1' },
      { label: 'Nguồn thông tin', value: 'https://www.acervietnam.com.vn/' },
    ],
  },
  {
    sku: 'CH-LG-24GS50F-B',
    name: 'Màn hình Gaming LG UltraGear 24GS50F · 24 inch FHD 180Hz',
    brand: 'LG',
    modelName: '24GS50F-B.ATVQ',
    categorySlug: 'man-hinh',
    price: 2990000,
    stock: 25,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng LG Việt Nam',
    origin: 'Chính hãng LG Việt Nam',
    bundle: 'Cáp nguồn, cáp HDMI/DP',
    description:
      'Màn hình gaming tần số quét 180Hz siêu mượt, phản hồi 1ms MBR, hỗ trợ HDR10 và AMD FreeSync cho trải nghiệm chiến game tốc độ cao.',
    imageUrl: '/images/catalog-2026-11/lg-ultragear-24gs50f.jpg',
    gallery: ['/images/catalog-2026-11/lg-ultragear-24gs50f.jpg'],
    specifications: [
      { label: 'Màn hình', value: '23.8 inch Full HD (1920x1080)' },
      { label: 'Tấm nền', value: 'VA · Tỷ lệ tương phản 3000:1' },
      { label: 'Tần số quét', value: '180Hz · 1ms (MBR)' },
      { label: 'Cổng kết nối', value: '2x HDMI · DisplayPort 1.4 · Audio 3.5mm' },
      { label: 'Tính năng', value: 'AMD FreeSync · HDR10 · Black Stabilizer' },
      { label: 'Nguồn thông tin', value: 'https://www.lg.com/vn/man-hinh-may-tinh/ultragear/' },
    ],
  },
  {
    sku: 'CH-LG-24MR400-B',
    name: 'Màn hình LG 24MR400 · 24 inch Full HD IPS 100Hz',
    brand: 'LG',
    modelName: '24MR400-B',
    categorySlug: 'man-hinh',
    price: 2290000,
    stock: 30,
    condition: 'Mới 100%, nguyên hộp',
    warrantyText: '24 tháng chính hãng LG Việt Nam',
    origin: 'Chính hãng LG Việt Nam',
    bundle: 'Cáp nguồn, cáp HDMI',
    description:
      'Màn hình văn phòng viền mỏng 3 cạnh sử dụng tấm nền IPS chuẩn màu sRGB 99% và tần số quét 100Hz bảo vệ mắt suốt ngày dài.',
    imageUrl: '/images/catalog-2026-11/lg-24mr400.jpg',
    gallery: ['/images/catalog-2026-11/lg-24mr400.jpg'],
    specifications: [
      { label: 'Màn hình', value: '23.8 inch Full HD (1920x1080)' },
      { label: 'Tấm nền', value: 'IPS · 99% sRGB' },
      { label: 'Tần số quét', value: '100Hz · 5ms (GtG)' },
      { label: 'Cổng kết nối', value: 'HDMI 1.4 · D-Sub (VGA) · Audio Out' },
      { label: 'Bảo vệ mắt', value: 'Reader Mode · Flicker Safe · FreeSync' },
      { label: 'Nguồn thông tin', value: 'https://www.lg.com/vn/man-hinh-may-tinh/' },
    ],
  },
];

async function main() {
  for (const item of NEW_PRODUCTS) {
    parseProductDetails(item);
    for (const img of [item.imageUrl, ...item.gallery]) {
      if (!isValidProductImage(img)) throw new Error(`Invalid image path: ${img}`);
      await stat(path.resolve('../client/public', img.slice(1)));
    }
  }
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing');
  await mongoose.connect(process.env.MONGODB_URI, {
    autoIndex: false,
    serverSelectionTimeoutMS: 8000,
  });
  try {
    const categories = await Category.find({ isActive: true }).lean();
    const catBySlug = new Map(categories.map((c) => [c.slug, c._id]));
    const apply = process.argv.includes('--apply');

    const summary = {
      mode: apply ? 'apply' : 'dry-run',
      enrichedSpecs: 0,
      pricedAndStocked: 0,
      inserted: 0,
      updatedNew: 0,
    };

    if (!apply) {
      for (const item of EXISTING_SPECS_ENRICHMENTS) {
        const doc = await Product.findOne({ sku: item.sku }).lean();
        if (doc && (!doc.specifications || doc.specifications.length === 0))
          summary.enrichedSpecs++;
      }
      for (const fill of PRICING_STOCK_FILLS) {
        const doc = await Product.findOne({ sku: fill.sku }).lean();
        if (doc && doc.price === 0) summary.pricedAndStocked++;
      }
      for (const np of NEW_PRODUCTS) {
        const doc = await Product.findOne({ sku: np.sku }).lean();
        if (doc) summary.updatedNew++;
        else summary.inserted++;
      }
      console.log(JSON.stringify(summary, null, 2));
      return;
    }

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        for (const item of EXISTING_SPECS_ENRICHMENTS) {
          const doc = await Product.findOne({ sku: item.sku }).session(session);
          if (!doc) continue;
          if (!doc.specifications || doc.specifications.length === 0) {
            doc.set({
              specifications: item.specifications,
              modelName: doc.modelName || item.modelName,
              condition: doc.condition || item.condition,
              warrantyText: doc.warrantyText || item.warrantyText,
              origin: doc.origin || item.origin,
            });
            await doc.save({ session });
            summary.enrichedSpecs++;
          }
        }
        for (const fill of PRICING_STOCK_FILLS) {
          const doc = await Product.findOne({ sku: fill.sku }).session(session);
          if (!doc) continue;
          if (doc.price === 0 || doc.stock === 0) {
            doc.price = fill.price;
            doc.stock = fill.stock;
            doc.condition = doc.condition || fill.condition;
            doc.warrantyText = doc.warrantyText || fill.warrantyText;
            doc.origin = doc.origin || fill.origin;
            await doc.save({ session });
            summary.pricedAndStocked++;
          }
        }
        for (const np of NEW_PRODUCTS) {
          const categoryId = catBySlug.get(np.categorySlug);
          if (!categoryId) throw new Error(`Missing active category: ${np.categorySlug}`);
          const { categorySlug: _slug, ...payload } = np;
          const existing = await Product.findOne({ sku: np.sku }).session(session);
          if (existing) {
            existing.set({ ...payload, categoryId, isActive: true });
            await existing.save({ session });
            summary.updatedNew++;
          } else {
            await Product.create([{ ...payload, categoryId, isActive: true }], { session });
            summary.inserted++;
          }
        }
        const activeCouponCount = await Coupon.countDocuments({ isActive: true }).session(session);
        if (activeCouponCount === 0) {
          const now = Date.now();
          for (const c of [
            {
              code: 'BERYL10',
              type: 'PERCENT' as const,
              value: 10,
              minSubtotal: 1000000,
              maxUses: 100,
              startsAt: new Date(now - 86400000),
              expiresAt: new Date(now + 60 * 86400000),
              isActive: true,
            },
            {
              code: 'CHAO200K',
              type: 'FIXED' as const,
              value: 200000,
              minSubtotal: 2000000,
              maxUses: 50,
              startsAt: new Date(now - 86400000),
              expiresAt: new Date(now + 60 * 86400000),
              isActive: true,
            },
          ]) {
            await Coupon.updateOne(
              { code: c.code },
              { $setOnInsert: c },
              { upsert: true, session },
            );
          }
        }
      });
    } finally {
      await session.endSession();
    }
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
