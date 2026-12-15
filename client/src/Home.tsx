import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  Copy,
  Headphones,
  ShieldCheck,
  Tag,
  TicketPercent,
  Truck,
} from 'lucide-react';
import { api, date, money } from './api';
import { useSession } from './context';
import { ProductCard, ProductImage, State } from './components';
import type { Product, PublicCoupon } from './types';
import { DiscoverySection } from './Discovery';
import { HeroSpotlight } from './HeroSpotlight';
import { BrandLogoMark } from './BrandLogos';

const previews = [
  ['Acer Aspire 15', 'acer-aspire-15.webp'],
  ['LG UltraGear 24GS50F', 'lg-ultragear-24gs50f.jpg'],
  ['Logitech G502 HERO', 'g502-hero-1.png'],
  ['Logitech MX Keys Mini', 'mx-keys-mini-1.png'],
].map(([name, file]) => ({ name, imageUrl: '/images/catalog-2026-11/' + file }));

function FeaturedPreview() {
  return (
    <div role="status">
      <p>Đang cập nhật giá và tồn kho…</p>
      <div className="product-grid home-product-grid">
        {previews.map((item) => (
          <Link
            className="product-card"
            key={item.name}
            to={'/products?search=' + encodeURIComponent(item.name)}
          >
            <ProductImage product={item} />
            <strong>{item.name}</strong>
            <span className="price-skeleton" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}

export function Home() {
  const { notify } = useSession();
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');
  const products = useQuery({
    queryKey: ['home-products'],
    queryFn: () => api<Product[]>('/products?limit=24'),
  });
  const facets = useQuery({
    queryKey: ['product-facets'],
    queryFn: () => api<{ brands: string[] }>('/products/facets'),
  });
  const coupons = useQuery({
    queryKey: ['public-coupons'],
    queryFn: () => api<PublicCoupon[]>('/coupons'),
  });
  const store = useQuery({
    queryKey: ['store-public'],
    queryFn: () =>
      api<{ shippingConfigured?: boolean; freeShippingThreshold?: number | null }>('/store'),
  });

  const available = [...(products.data?.data || [])].sort(
    (a, b) => Number(b.stock > 0) - Number(a.stock > 0),
  );
  const categoryKey = (product: Product) =>
    typeof product.categoryId === 'object' ? product.categoryId?._id : product.categoryId;
  const seen = new Set<string | null | undefined>();
  const diverse = available.filter((product) => {
    const key = categoryKey(product);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const chosen = new Set(diverse.map((product) => product._id));
  const baseSelection = [
    ...diverse,
    ...available.filter((product) => !chosen.has(product._id)),
  ].slice(0, 8);
  const selection = onlyInStock ? baseSelection.filter((p) => p.stock > 0) : baseSelection;
  const featured =
    baseSelection.find(
      (product) =>
        typeof product.categoryId === 'object' && /laptop/i.test(product.categoryId?.slug || ''),
    ) || baseSelection[0];
  const heroProducts = featured
    ? [featured, ...baseSelection.filter((product) => product._id !== featured._id)].slice(0, 4)
    : [];

  const activeCoupons = coupons.data?.data || [];
  const freeShip = store.data?.data.shippingConfigured
    ? store.data?.data.freeShippingThreshold
    : null;

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      /* fallback handled by notify */
    }
    setCopiedCode(code);
    notify(`Đã sao chép mã giảm giá ${code}. Dùng mã ở bước thanh toán.`);
    window.setTimeout(() => setCopiedCode((current) => (current === code ? '' : current)), 3000);
  };

  return (
    <>
      <div className="home-showcase">
        <section className="showcase-layout shell" aria-label="Thiết bị nổi bật">
          <div className="hero-copy">
            <span className="showcase-kicker">Công nghệ cho mỗi ngày</span>
            <h1>
              Chọn thiết bị.
              <br />
              <span>Nâng trải nghiệm.</span>
            </h1>
            <p>Laptop, màn hình và phụ kiện cho góc làm việc của bạn.</p>
            <div className="showcase-actions">
              <Link to="/products" className="button">
                Xem thiết bị <ArrowRight size={17} />
              </Link>
            </div>
          </div>
          <HeroSpotlight products={heroProducts} />
        </section>
      </div>

      <section className="shell home-highlights-strip" aria-label="Cam kết dịch vụ">
        <div className="highlight-pill">
          <ShieldCheck size={20} aria-hidden="true" />
          <div>
            <strong>Bảo hành rõ ràng</strong>
            <small>Quản lý đổi trả & bảo hành trong đơn hàng</small>
          </div>
        </div>
        <div className="highlight-pill">
          <Truck size={20} aria-hidden="true" />
          <div>
            <strong>Theo dõi hành trình</strong>
            <small>Cập nhật từng chặng giao nhận trực tuyến</small>
          </div>
        </div>
        <div className="highlight-pill">
          <TicketPercent size={20} aria-hidden="true" />
          <div>
            <strong>Ưu đãi minh bạch</strong>
            <small>Áp dụng mã giảm giá ngay trước khi đặt</small>
          </div>
        </div>
        <div className="highlight-pill">
          <Headphones size={20} aria-hidden="true" />
          <div>
            <strong>Tư vấn thiết bị 1-1</strong>
            <small>Nhắn trực tiếp với cửa hàng bất cứ lúc nào</small>
          </div>
        </div>
      </section>

      <DiscoverySection compact />

      {!!facets.data?.data.brands.length && (
        <section className="shell brand-showcase-section" aria-labelledby="home-brands-title">
          <div className="section-heading">
            <div>
              <span className="eyebrow">THƯƠNG HIỆU CHÍNH HÃNG</span>
              <h2 id="home-brands-title">Thương hiệu nổi bật</h2>
            </div>
            <Link to="/brands" className="text-link">
              Tất cả thương hiệu <ArrowRight size={17} />
            </Link>
          </div>
          <div className="home-brand-strip">
            {facets.data.data.brands.slice(0, 12).map((brand) => (
              <Link
                key={brand}
                to={`/brands/${encodeURIComponent(brand)}`}
                className="home-brand-card"
                title={brand}
              >
                <BrandLogoMark brand={brand} />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="shell promotions-section" aria-labelledby="promo-heading">
        <div className="section-heading">
          <div>
            <span className="eyebrow">ƯU ĐÃI & KHUYẾN MÃI</span>
            <h2 id="promo-heading">Mã giảm giá đang áp dụng.</h2>
            <p className="muted">Lưu mã để áp dụng trực tiếp tại bước xác nhận đơn hàng.</p>
          </div>
          <Link to="/cart" className="text-link">
            Đến giỏ hàng <ArrowRight size={17} />
          </Link>
        </div>
        <div className="promo-grid">
          {freeShip != null && freeShip > 0 && (
            <article className="promo-ticket promo-ticket-shipping">
              <div className="promo-ticket-main">
                <span className="promo-ticket-badge">
                  <Truck size={14} /> VẬN CHUYỂN
                </span>
                <h3>Miễn phí giao hàng</h3>
                <p>
                  Áp dụng tự động cho đơn hàng từ <strong>{money(freeShip)}</strong> trở lên.
                </p>
              </div>
              <div className="promo-ticket-foot">
                <span>Không cần nhập mã</span>
                <Link to="/products" className="text-link">
                  Mua sắm ngay →
                </Link>
              </div>
            </article>
          )}
          {activeCoupons.map((c) => (
            <article
              key={c._id}
              className={`promo-ticket${copiedCode === c.code ? ' is-copied' : ''}`}
            >
              <div className="promo-ticket-main">
                <span className="promo-ticket-badge">
                  <Tag size={14} /> MÃ GIẢM GIÁ
                </span>
                <h3>{c.type === 'PERCENT' ? `Giảm ${c.value}%` : `Giảm ${money(c.value)}`}</h3>
                <p>
                  {c.minSubtotal > 0
                    ? `Cho đơn từ ${money(c.minSubtotal)}`
                    : 'Áp dụng cho mọi đơn hàng'}{' '}
                  · Còn {c.remainingUses} lượt
                </p>
                <small className="promo-expiry">HSD: {date(c.expiresAt)}</small>
              </div>
              <div className="promo-ticket-foot">
                <code className="promo-code-chip">{c.code}</code>
                <button
                  type="button"
                  className="button small"
                  onClick={() => void copyCode(c.code)}
                >
                  {copiedCode === c.code ? (
                    <>
                      <Check size={14} />
                      Đã sao chép
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      Sao chép mã
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
          {!coupons.isLoading &&
            activeCoupons.length === 0 &&
            (freeShip == null || freeShip <= 0) && (
              <article className="promo-ticket promo-ticket-empty">
                <div className="promo-ticket-main">
                  <span className="promo-ticket-badge">
                    <TicketPercent size={14} /> ƯU ĐÃI CỬA HÀNG
                  </span>
                  <h3>Sẵn sàng nhận mã ưu đãi</h3>
                  <p>
                    Bạn có thể nhập mã khuyến mãi tại bước Thanh toán hoặc nhắn tin cho nhân viên để
                    hỏi chương trình ưu đãi đang mở.
                  </p>
                </div>
                <div className="promo-ticket-foot">
                  <Link to="/products" className="button small outline">
                    Xem thiết bị <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            )}
        </div>
      </section>

      <section id="featured-products" className="shell selected-products">
        <div className="section-heading collection-heading">
          <div className="collection-title">
            <p className="collection-kicker">GỢI Ý CHO BẠN</p>
            <h2>Thiết bị nổi bật</h2>
            <p className="collection-description">
              Chọn lọc các thiết bị tiêu biểu theo từng nhóm sản phẩm.
            </p>
          </div>
          <div className="featured-controls">
            <button
              type="button"
              className={`filter-pill-btn ${!onlyInStock ? 'active' : ''}`}
              onClick={() => setOnlyInStock(false)}
            >
              Tất cả gợi ý
            </button>
            <button
              type="button"
              className={`filter-pill-btn ${onlyInStock ? 'active' : ''}`}
              onClick={() => setOnlyInStock(true)}
            >
              Còn hàng sẵn
            </button>
            <Link to="/products" className="text-link">
              Xem tất cả <ArrowRight size={17} />
            </Link>
          </div>
        </div>
        {import.meta.env.MODE === 'vercel' && products.isLoading ? (
          <FeaturedPreview />
        ) : (
          <State
            loading={products.isLoading}
            error={products.error}
            retry={() => products.refetch()}
            empty={!selection.length}
          >
            <div className="product-grid home-product-grid">
              {selection.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </State>
        )}
      </section>
    </>
  );
}
