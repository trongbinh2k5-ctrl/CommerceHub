import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Cpu,
  CreditCard,
  HardDrive,
  Layers,
  Monitor,
  Package,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Truck,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import { api, money, saveBuyNowIntent, statusText } from './api';
import { useSession } from './context';
import { useCompare } from './Compare';
import type { Product } from './types';
import { productIllustration } from './product-media';
export function State({
  loading,
  error,
  retry,
  empty,
  children,
}: {
  loading?: boolean;
  error?: Error | null;
  retry?: () => void;
  empty?: boolean;
  children?: ReactNode;
}) {
  if (loading)
    return (
      <div className="state" role="status">
        <span className="spinner" />
        Đang tải dữ liệu…
      </div>
    );
  if (error)
    return (
      <div className="state error" role="alert">
        <p>{error.message}</p>
        {retry && (
          <button className="button outline" onClick={retry}>
            <RefreshCw size={16} />
            Thử lại
          </button>
        )}
      </div>
    );
  if (empty)
    return (
      <div className="state">
        <Package size={36} strokeWidth={1} />
        <h3>Chưa có nội dung ở đây.</h3>
        <p>Khi có dữ liệu mới, bạn sẽ tìm thấy tại đây.</p>
      </div>
    );
  return <>{children}</>;
}
export function ProductImage({
  product,
  className = '',
  priority = false,
}: {
  product: Pick<Product, 'name' | 'imageUrl'> & { sku?: string };
  className?: string;
  priority?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const illustration = !product.imageUrl ? productIllustration(product) : undefined;
  const source = product.imageUrl || illustration?.src;
  const visible = source && source !== failedUrl;
  useEffect(() => {
    setFailedUrl(undefined);
  }, [source]);
  return (
    <div
      className={`product-image ${className}${illustration ? ' is-illustration' : ''}`}
      data-image-kind={visible ? (illustration ? 'illustration' : 'product') : 'missing'}
    >
      {visible ? (
        <>
          <img
            key={source}
            src={source}
            alt={
              illustration
                ? `${illustration.label}, chưa có ảnh thực tế của ${product.name}`
                : product.name
            }
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            onError={() => setFailedUrl(source)}
          />
          {illustration && <span className="illustration-label">Ảnh minh họa</span>}
        </>
      ) : (
        <div
          className="image-placeholder"
          role="img"
          aria-label={`Chưa có ảnh cho ${product.name}`}
        >
          <Package size={48} strokeWidth={0.8} />
          <span>Ảnh đang cập nhật</span>
        </div>
      )}
    </div>
  );
}
export function Pagination({
  page,
  totalPages = 0,
  onPage,
}: {
  page: number;
  totalPages?: number;
  onPage: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Phân trang">
      <button
        className="button outline small"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        <ChevronLeft size={16} aria-hidden="true" />
        Trang trước
      </button>
      <span>
        Trang {page} / {totalPages}
      </span>
      <button
        className="button outline small"
        disabled={page >= totalPages}
        onClick={() => onPage(page + 1)}
      >
        Trang sau
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
function specIcon(label: string) {
  const key = label.toLowerCase();
  if (/chip|cpu|xử lý|socket|nhân|luồng|xung/.test(key)) return Cpu;
  if (/ram|bộ nhớ|lưu trữ|ổ cứng|ssd|tốc độ đọc/.test(key)) return HardDrive;
  if (/màn hình|độ phân giải|tấm nền|tần số quét|độ sáng|màu/.test(key)) return Monitor;
  if (/kết nối|bluetooth|wifi|cổng|giao tiếp/.test(key)) return Wifi;
  if (/pin|sạc|tdp|công suất/.test(key)) return BatteryCharging;
  if (/bảo hành|độ bền|kháng nước/.test(key)) return ShieldCheck;
  return Layers;
}

export function ProductCard({ product }: { product: Product; index?: number }) {
  const { user, notify } = useSession();
  const navigate = useNavigate();
  const client = useQueryClient();
  const compare = useCompare();
  const [buying, setBuying] = useState(false);
  const categoryName =
    typeof product.categoryId === 'object' ? product.categoryId?.name : undefined;
  const metaLabel = [product.brand, categoryName].filter(Boolean).join(' · ');
  const rawSpecs = (product.specifications || []).filter(
    (s) => !/nguồn thông tin|ngày tra cứu/i.test(s.label) && s.value.trim().length > 0,
  );
  const keySpecs = [...rawSpecs];
  if (
    product.warrantyText?.trim() &&
    keySpecs.length < 5 &&
    !keySpecs.some((s) => /bảo hành/i.test(s.label))
  ) {
    keySpecs.push({ label: 'Bảo hành', value: product.warrantyText.trim() });
  }
  const visibleSpecs = keySpecs.slice(0, 5);
  const compared = compare.has(product._id);

  const buyNow = async () => {
    if (!user) {
      saveBuyNowIntent({ productId: product._id, quantity: 1, name: product.name });
      notify('Đăng nhập để tiếp tục mua ngay.');
      navigate('/login', { state: { from: '/checkout', buyNowName: product.name } });
      return;
    }
    if (user.role !== 'CUSTOMER') {
      notify('Chức năng mua hàng dành cho tài khoản khách hàng.');
      return;
    }
    setBuying(true);
    try {
      await api('/cart/items', 'POST', { productId: product._id, quantity: 1 });
      await client.invalidateQueries({ queryKey: ['cart'] });
      navigate('/checkout');
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBuying(false);
    }
  };

  return (
    <article className="product-card">
      <Link
        to={`/products/${product._id}`}
        className="product-visual"
        aria-label={`Xem chi tiết ${product.name}`}
      >
        <ProductImage product={product} />
        {product.stock <= 0 && <span className="product-soldout-badge">Hết hàng</span>}
      </Link>
      <div className="product-info">
        {metaLabel && <span className="product-card-kicker">{metaLabel}</span>}
        <Link to={`/products/${product._id}`} title={product.name}>
          <h3>{product.name}</h3>
        </Link>
        {visibleSpecs.length > 0 && (
          <ul className="product-spec-list" aria-label="Thông số kỹ thuật nổi bật">
            {visibleSpecs.map((s, i) => {
              const Icon = specIcon(s.label);
              return (
                <li key={i} title={`${s.label}: ${s.value}`}>
                  <Icon size={12} aria-hidden="true" />
                  <span className="spec-item-label">{s.label}:</span>
                  <span className="spec-item-val">{s.value}</span>
                </li>
              );
            })}
          </ul>
        )}
        <div className="product-card-bottom">
          <p className="price">{product.price > 0 ? money(product.price) : 'Liên hệ báo giá'}</p>
          <span className={`product-availability ${product.stock > 0 ? 'available' : ''}`}>
            <span className="stock-indicator-dot" aria-hidden="true" />
            {product.stock > 0
              ? product.stock <= 5
                ? `Còn ${product.stock}`
                : 'Còn hàng'
              : 'Hết hàng'}
          </span>
        </div>
        <div className="product-card-actions">
          {product.stock > 0 && product.price > 0 ? (
            <button
              type="button"
              className="button small product-buy-now-btn"
              disabled={buying}
              onClick={() => void buyNow()}
            >
              <Zap size={14} aria-hidden="true" />
              {buying ? 'Đang xử lý…' : 'Mua ngay'}
            </button>
          ) : (
            <Link
              to={`/products/${product._id}`}
              className="button small outline product-buy-now-btn"
            >
              Xem chi tiết
            </Link>
          )}
          <button
            type="button"
            className={`compare-toggle-btn ${compared ? 'active' : ''}`}
            aria-pressed={compared}
            aria-label={compared ? `Bỏ so sánh ${product.name}` : `So sánh ${product.name}`}
            onClick={() => compare.toggle(product)}
          >
            {compared ? (
              <>
                <Scale size={14} aria-hidden="true" />
                <span className="compare-label">Đã chọn</span>
              </>
            ) : (
              <>
                <Plus size={14} aria-hidden="true" />
                <span className="compare-label">So sánh</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
export const Badge = ({ status }: { status: string }) => {
  const Icon = (
    {
      PENDING: Clock,
      CONFIRMED: CircleCheck,
      SHIPPING: Truck,
      DELIVERED: CircleCheck,
      CANCELLED: CircleX,
      PAID: CircleCheck,
      FAILED: CircleX,
      REFUNDED: CreditCard,
    } as Record<string, typeof Clock>
  )[status];
  return (
    <span className={`badge ${status.toLowerCase()}`}>
      {Icon && <Icon size={14} aria-hidden="true" />}
      {statusText[status] || status}
    </span>
  );
};
export function Dialog({
  title,
  children,
  close,
  className,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previousOverflow = document.body.style.overflow;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const bounds = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        )
          close();
      }}
    >
      <div className="dialog-inner">
        <div className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-button" onClick={close} aria-label="Đóng">
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function PageHeading({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{kicker}</span>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}
export const FormError = ({ error }: { error: string }) =>
  error ? (
    <p role="alert" className="form-error">
      <CircleAlert size={16} aria-hidden="true" /> {error}
    </p>
  ) : null;

export function PaymentBadge({ status }: { status: string }) {
  return status === 'PENDING' ? (
    <span className="badge pending">
      <Clock size={14} aria-hidden="true" />
      Chưa thanh toán
    </span>
  ) : (
    <Badge status={status} />
  );
}
