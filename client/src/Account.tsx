import { RefundRecipient } from './RefundRecipient';
import { DeliveryAddressFields } from './DeliveryAddressFields';
import { CustomerOrders, ReorderButton } from './CustomerOrders';
import { RefundStatus } from './RefundStatus';
import { CustomerOrderStatus } from './CustomerOrderStatus';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  Clock,
  Truck,
  ShieldCheck,
  UserRound,
  Bell,
  MessageCircle,
  MapPin,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { api, ApiError, date, money, peekBuyNowIntent, popBuyNowIntent } from './api';
import { useSession } from './context';
import {
  Badge,
  PaymentBadge,
  Dialog,
  FormError,
  PageHeading,
  Pagination,
  State,
} from './components';
import type {
  Address,
  Cart,
  Order,
  Payment,
  PublicCoupon,
  Review,
  ReviewPage,
  Shipment,
} from './types';
import { VnpayAction } from './Vnpay';
import { SepayAction, openSepay } from './Sepay';
import { ReviewEditor } from './ReviewEditor';
import { ProfileSettings } from './AccountExtras';
import { CustomerServices } from './CustomerServices';
import { StaffApplicationForm } from './StaffApplications';
import { ProductImage } from './components';
import { withViewTransition } from './viewTransition';
export function Auth({ register = false }: { register?: boolean }) {
  const { user, loading, login, notify } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const finishing = useRef(false);
  const options = useQuery({
    queryKey: ['auth-options'],
    queryFn: () =>
      api<{ emailDeliveryAvailable: boolean; verificationRequired: boolean }>('/auth/options'),
  });
  const navState = location.state as { from?: string; buyNowName?: string } | null;
  const from = navState?.from || '/account';
  const buyNowName =
    from === '/checkout'
      ? navState?.buyNowName || peekBuyNowIntent()?.name || 'sản phẩm đã chọn'
      : undefined;
  if (loading) return <State loading />;
  if (user && !busy && !finishing.current)
    return (
      <Navigate to={from === '/checkout' && user.role !== 'CUSTOMER' ? '/admin' : from} replace />
    );
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    finishing.current = true;
    setBusy(true);
    setError('');
    try {
      const email = String(f.get('email')),
        password = String(f.get('password'));
      if (new TextEncoder().encode(password).length > 72)
        throw new Error('Mật khẩu quá dài. Vui lòng dùng mật khẩu ngắn hơn.');
      if (register) {
        if (password !== f.get('confirm')) throw new Error('Mật khẩu nhập lại chưa khớp.');
        const { data } = await api<{ verificationRequired: boolean; emailSent: boolean }>(
          '/auth/register',
          'POST',
          { fullName: f.get('fullName'), email, password },
        );
        if (data.verificationRequired) {
          finishing.current = false;
          navigate('/verify-email', { state: { email, emailSent: data.emailSent } });
          return;
        }
        if (data.emailSent) notify('Tài khoản đã được tạo. Kiểm tra email để xác minh.');
      }
      await login(email, password);
      const pending = from === '/checkout' ? popBuyNowIntent() : null;
      if (pending) {
        try {
          await api('/cart/items', 'POST', {
            productId: pending.productId,
            quantity: pending.quantity,
          });
          await client.invalidateQueries({ queryKey: ['cart'] });
          navigate('/checkout', { replace: true });
          return;
        } catch (buyErr) {
          notify((buyErr as Error).message);
          navigate(`/products/${pending.productId}`, { replace: true });
          return;
        }
      }
      navigate(from, { replace: true });
    } catch (e) {
      finishing.current = false;
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell auth-layout">
      <div className="auth-editorial">
        <span className="eyebrow">Tài khoản BerylCore</span>
        <h1>
          Tài khoản của bạn.
          <br />
          <span className="serif-word">Mọi thứ trong tầm tay.</span>
        </h1>
        <p>Theo dõi đơn hàng, quản lý hồ sơ và địa chỉ nhận hàng.</p>
      </div>
      <div className="auth-form">
        <h2>{register ? 'Tạo tài khoản.' : 'Đăng nhập.'}</h2>
        {buyNowName && (
          <p className="subtle-box">
            Đăng nhập bằng tài khoản khách hàng để hoàn tất <strong>Mua ngay</strong>: {buyNowName}.
          </p>
        )}
        {register && options.data?.data.emailDeliveryAvailable === false && (
          <p className="subtle-box">
            Dịch vụ email chưa được kết nối. Trạng thái xác minh sẽ hiển thị trong hồ sơ; hệ thống
            không gửi mã khi chưa cấu hình.
          </p>
        )}
        <form key={String(register)} onSubmit={submit}>
          {register && (
            <label>
              Họ và tên
              <input name="fullName" required maxLength={100} autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" />
          </label>
          <label>
            Mật khẩu
            <input
              name="password"
              type={show ? 'text' : 'password'}
              required
              minLength={register ? 8 : 1}
              maxLength={72}
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </label>
          {register && (
            <label>
              Nhập lại mật khẩu
              <input
                name="confirm"
                type={show ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
          )}
          <button
            type="button"
            className="text-link"
            aria-pressed={show}
            onClick={() => setShow(!show)}
          >
            {show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          </button>
          <FormError error={error} />
          <button
            className="button"
            disabled={
              busy ||
              (register &&
                options.data?.data.verificationRequired === true &&
                !options.data.data.emailDeliveryAvailable)
            }
          >
            {busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}
            <ArrowUpRight size={20} />
          </button>
        </form>
        {!register && (
          <p>
            <Link className="text-link" to="/forgot-password">
              Quên mật khẩu?
            </Link>{' '}
            ·{' '}
            <Link className="text-link" to="/verify-email">
              Xác minh email
            </Link>
          </p>
        )}
        <p className="muted">
          {register ? 'Bạn đã có tài khoản?' : 'Lần đầu đến BerylCore?'}{' '}
          <Link to={register ? '/login' : '/register'} state={{ from, buyNowName }}>
            {register ? 'Đăng nhập' : 'Tạo tài khoản'}
          </Link>
        </p>
      </div>
    </div>
  );
}

function AddressForm({
  address,
  close,
  onSaved,
}: {
  address?: Address;
  close: () => void;
  onSaved?: (address: Address) => void;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const query = useQueryClient();
  const fields: [keyof Address, string][] = [
    ['fullName', 'Người nhận'],
    ['phone', 'Số điện thoại'],
    ['province', 'Tỉnh / Thành phố'],
    ['ward', 'Phường / Xã'],
    ['detail', 'Số nhà, đường, địa chỉ chi tiết'],
    ['label', 'Ghi chú địa chỉ (tùy chọn)'],
  ];
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(fields.map(([key]) => [key, form.get(key)]));
    setBusy(true);
    try {
      const saved = await api<Address>(
        address ? `/addresses/${address._id}` : '/addresses',
        address ? 'PATCH' : 'POST',
        data,
      );
      onSaved?.(saved.data);
      await query.invalidateQueries({ queryKey: ['addresses'] });
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={address ? 'Sửa địa chỉ' : 'Thêm địa chỉ'} close={close}>
      <form onSubmit={submit}>
        {fields.map(([key, label]) =>
          key === 'province' ? (
            <DeliveryAddressFields key={key} address={address} />
          ) : key === 'ward' ? null : (
            <label key={key}>
              {label}
              <input
                minLength={key === 'detail' ? 8 : undefined}
                name={key}
                defaultValue={String(address?.[key] || '')}
                required={key !== 'label'}
                maxLength={
                  key === 'phone' ? 10 : key === 'detail' ? 255 : key === 'label' ? 50 : 100
                }
                type={key === 'phone' ? 'tel' : 'text'}
                pattern={key === 'phone' ? '0[0-9]{9}' : undefined}
                placeholder={key === 'phone' ? '0901234567' : ''}
              />
            </label>
          ),
        )}
        <FormError error={error} />
        <button className="button" disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu địa chỉ'}
          <Check size={17} />
        </button>
      </form>
    </Dialog>
  );
}
export function Account() {
  const [reviewEditor, setReviewEditor] = useState<Review | null>(null);
  const { user, loading, notify } = useSession();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const requestedTab = params.get('tab') || 'profile';
  const tab = [
    'profile',
    'orders',
    'addresses',
    'reviews',
    'support',
    'notifications',
    'staff-application',
  ].includes(requestedTab)
    ? requestedTab
    : 'orders';
  const [reviewPage, setReviewPage] = useState(1);
  const [editor, setEditor] = useState<Address | 'new' | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const query = useQueryClient();
  const addresses = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => api<Address[]>('/addresses'),
    enabled: !!user && user.role === 'CUSTOMER' && tab === 'addresses',
  });
  const reviews = useQuery({
    queryKey: ['my-reviews', user?.id, reviewPage],
    queryFn: () => api<ReviewPage>(`/reviews/me?page=${reviewPage}`),
    enabled: !!user && user.role === 'CUSTOMER' && tab === 'reviews',
  });
  const reviewPages = reviews.data?.data.pagination?.totalPages;
  useEffect(() => {
    if (reviewPages !== undefined && reviewPage > Math.max(1, reviewPages))
      setReviewPage(Math.max(1, reviewPages));
  }, [reviewPages, reviewPage]);
  const action = async (path: string, method: string, body?: unknown) => {
    setBusy(true);
    setError('');
    try {
      await api(path, method, body);
      await query.invalidateQueries({ queryKey: ['addresses'] });
      await Promise.all(
        [['my-reviews'], ['product-reviews'], ['review-summary']].map((queryKey) =>
          query.invalidateQueries({ queryKey }),
        ),
      );
      setDeleting(null);
      notify('Đã cập nhật.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const stageRef = useRef<HTMLElement>(null);
  const switchTab = (nextTab: string) => {
    withViewTransition(
      () => setParams({ tab: nextTab }),
      () => {
        if (!document.activeElement || document.activeElement === document.body) {
          stageRef.current?.focus({ preventScroll: true });
        }
      },
    );
  };
  if (loading) return <State loading />;
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  const isOrdersWorkspace = ['orders', 'addresses', 'reviews', 'support'].includes(tab);
  return (
    <div className="shell account-page">
      <PageHeading
        kicker="KHÔNG GIAN CỦA BẠN"
        title={`Chào ${user.fullName.split(' ').at(-1)}.`}
      ></PageHeading>
      <div className="account-layout">
        <aside className="account-nav">
          <div>
            <span className="avatar">{user.fullName.charAt(0)}</span>
            <strong>{user.fullName}</strong>
            <small>{user.email}</small>
          </div>
          {user.role === 'CUSTOMER' ? (
            <>
              {[
                ['profile', 'Hồ sơ & bảo mật', tab === 'profile'],
                ['orders', 'Đơn hàng của tôi', isOrdersWorkspace],
                ['notifications', 'Thông báo', tab === 'notifications'],
              ].map(([value, label, isActive]) => (
                <button
                  key={String(value)}
                  className={isActive ? 'active' : ''}
                  onClick={() => switchTab(String(value))}
                >
                  {(() => {
                    const Icon =
                      (
                        { profile: UserRound, orders: Package, notifications: Bell } as Record<
                          string,
                          typeof Package
                        >
                      )[String(value)] || UserRound;
                    return <Icon size={18} aria-hidden="true" />;
                  })()}
                  {String(label)}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
              ))}
              <Link className="account-nav-link" to="/messages">
                <MessageCircle size={18} aria-hidden="true" />
                Tin nhắn & tư vấn
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <hr className="account-nav-divider" />
              <button
                className={tab === 'staff-application' ? 'active' : ''}
                onClick={() => switchTab('staff-application')}
              >
                <UserRound size={18} aria-hidden="true" />
                Đăng ký làm nhân viên
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </>
          ) : (
            <Link className="button" to="/admin">
              Đến quản trị <ArrowRight size={17} />
            </Link>
          )}
        </aside>
        <section
          ref={stageRef}
          tabIndex={-1}
          className={`account-content${user.role === 'CUSTOMER' ? ' has-vt' : ''}`}
        >
          <FormError error={error} />
          {user.role !== 'CUSTOMER' ? (
            <>
              <p>Tài khoản {user.role}. Các công cụ vận hành nằm trong trang quản trị.</p>
              <ProfileSettings />
            </>
          ) : (
            <>
              {isOrdersWorkspace && (
                <nav className="orders-workspace-tabs" aria-label="Quản lý trong đơn hàng">
                  {[
                    ['orders', 'Danh sách đơn hàng', Package],
                    ['addresses', 'Sổ địa chỉ', MapPin],
                    ['reviews', 'Đánh giá của tôi', Star],
                    ['support', 'Đổi trả & bảo hành', ShieldCheck],
                  ].map(([value, label, Icon]) => {
                    const TabIcon = Icon as typeof Package;
                    return (
                      <button
                        key={String(value)}
                        type="button"
                        className={tab === value ? 'active' : ''}
                        onClick={() => switchTab(String(value))}
                      >
                        <TabIcon size={16} aria-hidden="true" />
                        {String(label)}
                      </button>
                    );
                  })}
                </nav>
              )}
              {tab === 'support' || tab === 'notifications' ? (
                <CustomerServices key={tab} tab={tab} />
              ) : tab === 'staff-application' ? (
                <StaffApplicationForm />
              ) : tab === 'profile' ? (
                <ProfileSettings />
              ) : tab === 'addresses' ? (
                <>
                  <div className="section-heading">
                    <h2>Sổ địa chỉ</h2>
                    <button className="button small" onClick={() => setEditor('new')}>
                      <Plus size={16} />
                      Thêm địa chỉ
                    </button>
                  </div>
                  <State
                    loading={addresses.isLoading}
                    error={addresses.error}
                    retry={() => addresses.refetch()}
                    empty={!addresses.data?.data.length}
                  >
                    <div className="address-grid">
                      {addresses.data?.data.map((a) => (
                        <article key={a._id} className="address-card">
                          <div>
                            <MapPin size={18} />
                            {a.isDefault && <span className="badge delivered">Mặc định</span>}
                          </div>
                          <h3>{a.fullName}</h3>
                          <p>
                            {a.phone}
                            <br />
                            {a.detail}
                            <br />
                            {a.ward}, {a.province}
                          </p>
                          <div className="inline-actions">
                            <button onClick={() => setEditor(a)}>Sửa</button>
                            {!a.isDefault && (
                              <button
                                disabled={busy}
                                onClick={() => action(`/addresses/${a._id}/default`, 'PATCH')}
                              >
                                Đặt mặc định
                              </button>
                            )}
                            <button data-tone="danger" onClick={() => setDeleting(a._id)}>
                              Xóa
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </State>
                </>
              ) : tab === 'reviews' ? (
                <>
                  <h2>Đánh giá của tôi</h2>
                  {reviewEditor && (
                    <ReviewEditor review={reviewEditor} close={() => setReviewEditor(null)} />
                  )}
                  <State
                    loading={reviews.isLoading}
                    error={reviews.error}
                    retry={() => reviews.refetch()}
                    empty={!reviews.data?.data.items.length}
                  >
                    {reviews.data?.data.items.map((r) => (
                      <article key={r._id} className="order-card">
                        <Badge status={r.status} />
                        <h3>{r.title}</h3>
                        <p>
                          {'★'.repeat(r.rating)} — {r.comment}
                        </p>
                        {r.status !== 'DELETED' && (
                          <button className="text-link" onClick={() => setReviewEditor(r)}>
                            Sửa đánh giá
                          </button>
                        )}
                        {r.status !== 'DELETED' && (
                          <button
                            data-tone="danger"
                            disabled={busy}
                            className="text-link"
                            onClick={() => setDeleting(`review:${r._id}`)}
                          >
                            Xóa đánh giá
                          </button>
                        )}
                      </article>
                    ))}
                  </State>
                  <Pagination
                    page={reviewPage}
                    totalPages={reviews.data?.data.pagination?.totalPages}
                    onPage={setReviewPage}
                  />
                </>
              ) : (
                <CustomerOrders />
              )}
            </>
          )}
        </section>
      </div>
      {editor && (
        <AddressForm
          address={editor === 'new' ? undefined : editor}
          close={() => setEditor(null)}
        />
      )}
      {deleting && (
        <Dialog title="Xác nhận xóa" close={() => setDeleting(null)}>
          <p>Bạn muốn xóa {deleting.startsWith('review:') ? 'đánh giá' : 'địa chỉ'} này?</p>
          <FormError error={error} />
          <button
            className="button danger"
            disabled={busy}
            onClick={() =>
              action(
                deleting.startsWith('review:')
                  ? `/reviews/${deleting.slice(7)}`
                  : `/addresses/${deleting}`,
                'DELETE',
              )
            }
          >
            Xóa
          </button>
        </Dialog>
      )}
    </div>
  );
}
export function CartPage() {
  const { user } = useSession();
  const query = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cart = useQuery({ queryKey: ['cart', user?.id], queryFn: () => api<Cart>('/cart') });
  const data = cart.data?.data;
  const coupons = useQuery({
    queryKey: ['public-coupons'],
    queryFn: () => api<PublicCoupon[]>('/coupons'),
  });
  const store = useQuery({
    queryKey: ['store-public'],
    queryFn: () =>
      api<{ shippingConfigured?: boolean; freeShippingThreshold?: number | null }>('/store'),
  });
  const freeShip = store.data?.data.shippingConfigured
    ? store.data?.data.freeShippingThreshold
    : null;
  const activeCoupons = coupons.data?.data || [];
  const change = async (id: string, quantity?: number) => {
    setBusy(true);
    setError('');
    try {
      await api(
        `/cart/items/${id}`,
        quantity === undefined ? 'DELETE' : 'PATCH',
        quantity === undefined ? undefined : { quantity },
      );
      await query.invalidateQueries({ queryKey: ['cart'] });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell cart-page">
      <PageHeading kicker="BC / LỰA CHỌN CỦA BẠN" title="Giỏ hàng.">
        <Link to="/products" className="text-link">
          Tiếp tục khám phá <ArrowUpRight size={17} />
        </Link>
      </PageHeading>
      <FormError error={error} />
      <State loading={cart.isLoading} error={cart.error} retry={() => cart.refetch()}>
        {data?.items.length ? (
          <div className="checkout-layout">
            <div>
              {data.items.map((item) => (
                <article className="cart-row" key={item.productId}>
                  <div className="cart-thumbnail">
                    <ProductImage
                      product={{ name: item.name || 'Sản phẩm', imageUrl: item.imageUrl }}
                    />
                  </div>
                  <div>
                    <Link to={`/products/${item.productId}`}>
                      <h3>{item.name || 'Sản phẩm không còn khả dụng'}</h3>
                    </Link>
                    <p className="muted">
                      {item.available
                        ? money(item.price ?? 0)
                        : item.unavailableReason === 'INSUFFICIENT_STOCK'
                          ? `Chỉ còn ${item.stock} sản phẩm — giảm số lượng hoặc xóa khỏi giỏ`
                          : 'Tạm ngừng bán — vui lòng xóa khỏi giỏ'}
                    </p>
                    <div className="quantity">
                      <button
                        aria-label={`Giảm số lượng ${item.name}`}
                        disabled={
                          busy ||
                          item.quantity <= 1 ||
                          (!item.available && item.unavailableReason !== 'INSUFFICIENT_STOCK') ||
                          item.stock < 1
                        }
                        onClick={() =>
                          change(item.productId, Math.min(item.quantity - 1, item.stock))
                        }
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        aria-label={`Tăng số lượng ${item.name}`}
                        disabled={
                          busy || item.quantity >= Math.min(99, item.stock) || !item.available
                        }
                        onClick={() => change(item.productId, item.quantity + 1)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                  <div className="cart-row-end">
                    <strong>{item.available ? money(item.subtotal ?? 0) : '—'}</strong>
                    <button
                      className="icon-button"
                      data-tone="danger"
                      aria-label={`Xóa ${item.name}`}
                      disabled={busy}
                      onClick={() => change(item.productId)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <aside className="summary">
              <span className="eyebrow">TÓM TẮT LỰA CHỌN</span>
              <h2>Đơn hàng của bạn</h2>
              {freeShip != null && freeShip > 0 && (
                <section className="freeship-progress">
                  {data.totalAmount >= freeShip ? (
                    <p className="freeship-done">
                      ✓ Đã đạt miễn phí vận chuyển (từ {money(freeShip)})
                    </p>
                  ) : (
                    <>
                      <p>
                        Mua thêm <strong>{money(freeShip - data.totalAmount)}</strong> để miễn phí
                        giao hàng
                      </p>
                      <div className="freeship-bar">
                        <span
                          style={{
                            width: `${Math.min(100, Math.round((data.totalAmount / freeShip) * 100))}%`,
                          }}
                        />
                      </div>
                    </>
                  )}
                </section>
              )}
              <div>
                <span>Số lượng</span>
                <span>{data.totalQuantity}</span>
              </div>
              <div>
                <span>Tạm tính</span>
                <span>{money(data.totalAmount)}</span>
              </div>
              <div className="summary-total">
                <strong>Tổng tạm tính</strong>
                <strong>{money(data.totalAmount)}</strong>
              </div>
              {activeCoupons.length > 0 && (
                <p className="cart-coupon-hint">
                  <Tag size={15} />
                  <span>
                    Có <strong>{activeCoupons.length} mã giảm giá</strong> sẵn sàng áp dụng ở bước
                    thanh toán (
                    {activeCoupons
                      .slice(0, 2)
                      .map((c) => c.code)
                      .join(', ')}
                    {activeCoupons.length > 2 ? '…' : ''}).
                  </span>
                </p>
              )}
              {data.unavailableCount > 0 ? (
                <p role="alert" className="form-error">
                  Vui lòng điều chỉnh số lượng hoặc xóa sản phẩm không khả dụng trước khi đặt hàng.
                </p>
              ) : (
                <Link className="button" to="/checkout">
                  Tiến hành đặt hàng <ArrowRight size={19} />
                </Link>
              )}
              <p className="muted">Mã giảm giá được áp dụng khi đặt hàng.</p>
            </aside>
          </div>
        ) : (
          <div className="state">
            <ShoppingBag size={50} strokeWidth={1} />
            <h2>Chưa có thiết bị nào trong giỏ.</h2>
            <p>Một lựa chọn mới đang đợi bạn.</p>
            <Link to="/products" className="button">
              Khám phá thiết bị <ArrowUpRight size={18} />
            </Link>
          </div>
        )}
      </State>
    </div>
  );
}
export function Checkout() {
  const { user } = useSession();
  const navigate = useNavigate();
  const query = useQueryClient();
  const [addressId, setAddressId] = useState('');
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [editor, setEditor] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const paymentOptions = useQuery({
    queryKey: ['payment-options'],
    queryFn: () => api<{ enabled: boolean; checkoutOrigin?: string }>('/payments/sepay/options'),
  });
  const attempt = useRef<{ fingerprint: string; key: string } | null>(null);
  const addresses = useQuery({
    queryKey: ['addresses', user?.id],
    queryFn: () => api<Address[]>('/addresses'),
  });
  const cart = useQuery({ queryKey: ['cart', user?.id], queryFn: () => api<Cart>('/cart') });
  const availableCoupons = useQuery({
    queryKey: ['public-coupons'],
    queryFn: () => api<PublicCoupon[]>('/coupons'),
  });
  const chosen =
    addresses.data?.data.find((a) => a._id === addressId)?._id ||
    addresses.data?.data.find((a) => a.isDefault)?._id ||
    addresses.data?.data[0]?._id ||
    '';
  type Quote = {
    subtotal: number;
    discountAmount: number;
    shippingFee: number;
    totalAmount: number;
    shippingNote: string;
  };
  const quoteKey = [
    'checkout-quote',
    user?.id,
    appliedCoupon,
    JSON.stringify(cart.data?.data.items),
  ];
  const quote = useQuery({
    queryKey: quoteKey,
    queryFn: () =>
      api<Quote>('/orders/quote', 'POST', appliedCoupon ? { couponCode: appliedCoupon } : {}),
    enabled: !!cart.data?.data.items.length && !cart.data.data.unavailableCount,
  });
  const dirty = coupon.trim().toUpperCase() !== appliedCoupon;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !quote.data || dirty) return;
    if (paymentMethod === 'SEPAY' && !paymentOptions.data?.data.enabled) {
      setError('SePay hiện chưa sẵn sàng. Vui lòng chọn COD hoặc thử lại sau.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const fresh = await api<Quote>(
        '/orders/quote',
        'POST',
        appliedCoupon ? { couponCode: appliedCoupon } : {},
      );
      if (fresh.data.totalAmount !== quote.data.data.totalAmount) {
        query.setQueryData(quoteKey, fresh);
        throw new Error('Giá hoặc khuyến mãi đã thay đổi. Kiểm tra tổng tiền rồi xác nhận lại.');
      }
      const fingerprint = JSON.stringify({
        user: user?.id,
        chosen,
        appliedCoupon,
        paymentMethod,
        items: cart.data?.data.items,
        total: fresh.data.totalAmount,
      });
      if (attempt.current?.fingerprint !== fingerprint)
        attempt.current = { fingerprint, key: crypto.randomUUID() };
      const { data } = await api<Order>(
        '/orders',
        'POST',
        {
          addressId: chosen,
          paymentMethod,
          ...(appliedCoupon ? { couponCode: appliedCoupon } : {}),
          expectedTotal: fresh.data.totalAmount,
        },
        { 'Idempotency-Key': attempt.current.key },
      );
      await Promise.all([
        query.invalidateQueries({ queryKey: ['cart'] }),
        query.invalidateQueries({ queryKey: ['orders'] }),
        query.invalidateQueries({ queryKey: ['order-summary'] }),
        query.invalidateQueries({ queryKey: ['header-notifications'] }),
      ]);
      navigate('/orders/' + data._id, { replace: true, state: { placed: true } });
      if (paymentMethod === 'SEPAY') {
        try {
          await openSepay(data._id);
        } catch (e) {
          navigate('/orders/' + data._id, {
            replace: true,
            state: {
              placed: true,
              paymentError:
                'Đơn hàng đã được tạo nhưng chưa mở được SePay: ' + (e as Error).message,
            },
          });
        }
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell checkout-page">
      <PageHeading kicker="BC / THANH TOÁN" title="Xác nhận đơn hàng">
        <Link to="/cart" className="text-link">
          Quay lại giỏ hàng
        </Link>
      </PageHeading>
      <State
        loading={addresses.isLoading || cart.isLoading}
        error={addresses.error || cart.error}
        retry={() => {
          addresses.refetch();
          cart.refetch();
        }}
      >
        {cart.data?.data.items.length ? (
          <form className="checkout-layout" onSubmit={submit}>
            <section>
              <div className="section-heading">
                <h2>Địa chỉ nhận hàng</h2>
                <button type="button" className="text-link" onClick={() => setEditor(true)}>
                  Thêm địa chỉ <Plus size={16} />
                </button>
              </div>
              {!addresses.data?.data.length && <p>Thêm địa chỉ để tiếp tục.</p>}
              {addresses.data?.data.map((a) => (
                <label
                  key={a._id}
                  className={'address-choice ' + (chosen === a._id ? 'selected' : '')}
                >
                  <input
                    type="radio"
                    name="address"
                    checked={chosen === a._id}
                    onChange={() => setAddressId(a._id)}
                    required
                  />
                  <div className="address-choice-body">
                    <div className="address-choice-head">
                      <strong>
                        {a.fullName} · {a.phone}
                      </strong>
                      {a.isDefault && <span className="address-tag-default">Mặc định</span>}
                    </div>
                    <span>
                      {a.detail}, {a.ward}, {a.province}
                    </span>
                  </div>
                </label>
              ))}
              <h2>Phương thức thanh toán</h2>
              <div className="payment-method-group">
                <div
                  className={
                    'address-choice payment-method-choice ' +
                    (paymentMethod === 'COD' ? 'selected' : '')
                  }
                  onClick={() => setPaymentMethod('COD')}
                  tabIndex={0}
                  role="button"
                  aria-pressed={paymentMethod === 'COD'}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') setPaymentMethod('COD');
                  }}
                >
                  <div className="payment-method-card">
                    <div className="payment-method-header">
                      <strong>Thanh toán khi nhận hàng (COD)</strong>
                      <span className="payment-method-badge">Tiền mặt</span>
                    </div>
                    <span className="payment-method-desc">
                      Kiểm tra sản phẩm tận tay, thanh toán trực tiếp cho nhân viên giao hàng.
                    </span>
                  </div>
                </div>
                <div
                  className={
                    'address-choice payment-method-choice ' +
                    (paymentMethod === 'SEPAY' ? 'selected ' : '') +
                    (!paymentOptions.data?.data.enabled ? 'unavailable' : '')
                  }
                  onClick={() => {
                    if (paymentOptions.data?.data.enabled) setPaymentMethod('SEPAY');
                  }}
                  tabIndex={paymentOptions.data?.data.enabled ? 0 : -1}
                  role="button"
                  aria-pressed={paymentMethod === 'SEPAY'}
                  onKeyDown={(e) => {
                    if ((e.key === ' ' || e.key === 'Enter') && paymentOptions.data?.data.enabled)
                      setPaymentMethod('SEPAY');
                  }}
                >
                  <div className="payment-method-card">
                    <div className="payment-method-header">
                      <strong>Chuyển khoản SePay (VietQR)</strong>
                      <span className="payment-method-badge featured">Khuyên dùng · Tự động</span>
                    </div>
                    <span className="payment-method-desc">
                      {paymentOptions.data?.data.enabled
                        ? 'Quét mã VietQR tiện lợi qua mọi ứng dụng ngân hàng hoặc ví điện tử.'
                        : 'Chưa sẵn sàng — cửa hàng cần cấu hình thanh toán.'}
                    </span>
                  </div>
                </div>
              </div>
              <p>
                <Link to="/policies/shipping">Chính sách giao hàng</Link> ·{' '}
                <Link to="/policies/returns">Đổi trả và bảo hành</Link>
              </p>
            </section>
            <aside className="summary">
              <h2>Kiểm tra trước khi đặt</h2>
              {cart.data.data.items.map((i) => (
                <div key={i.productId}>
                  <span>
                    {i.name} × {i.quantity}
                  </span>
                  <span>{money(i.subtotal ?? 0)}</span>
                </div>
              ))}
              <label>
                Mã giảm giá
                <input
                  value={coupon}
                  onChange={(e) => setCoupon(e.target.value)}
                  maxLength={64}
                  placeholder="Nhập mã giảm giá"
                />
              </label>
              <button
                type="button"
                className="button outline small"
                disabled={busy || quote.isFetching}
                onClick={() => {
                  setAppliedCoupon(coupon.trim().toUpperCase());
                  if (!dirty) quote.refetch();
                }}
              >
                Áp dụng mã
              </button>
              {appliedCoupon && !dirty && (
                <p className="coupon-success-pill">
                  ✓ Đã áp dụng mã: <strong>{appliedCoupon}</strong>
                </p>
              )}
              {dirty && (
                <p className="coupon-dirty-warning">Nhấn áp dụng hoặc xóa mã trước khi đặt hàng.</p>
              )}
              {!!availableCoupons.data?.data.length && (
                <div className="checkout-coupon-picker">
                  <span className="checkout-coupon-label">
                    <Tag size={14} />
                    Chọn nhanh mã ưu đãi:
                  </span>
                  <div className="checkout-coupon-list">
                    {availableCoupons.data.data.map((c) => {
                      const eligible = (cart.data?.data.totalAmount || 0) >= c.minSubtotal;
                      const isApplied = appliedCoupon === c.code;
                      return (
                        <button
                          key={c._id}
                          type="button"
                          disabled={busy || !eligible}
                          className={`checkout-coupon-pill ${isApplied ? 'applied' : ''}`}
                          onClick={() => {
                            if (isApplied) {
                              setCoupon('');
                              setAppliedCoupon('');
                            } else {
                              setCoupon(c.code);
                              setAppliedCoupon(c.code);
                            }
                          }}
                        >
                          <strong>{c.code}</strong>
                          <span>
                            {c.type === 'PERCENT' ? `Giảm ${c.value}%` : `Giảm ${money(c.value)}`}
                            {c.minSubtotal > 0 ? ` · từ ${money(c.minSubtotal)}` : ''}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <State
                loading={quote.isLoading || quote.isFetching}
                error={quote.error}
                retry={() => quote.refetch()}
              >
                {quote.data && (
                  <>
                    <div>
                      <span>Tiền hàng</span>
                      <span>{money(quote.data.data.subtotal)}</span>
                    </div>
                    <div>
                      <span>Giảm giá</span>
                      <span>−{money(quote.data.data.discountAmount)}</span>
                    </div>
                    <div>
                      <span>Phí giao hàng</span>
                      <span>{money(quote.data.data.shippingFee)}</span>
                    </div>
                    <p className="muted">{quote.data.data.shippingNote}</p>
                    <div className="summary-total">
                      <strong>Tổng thanh toán</strong>
                      <strong>{money(quote.data.data.totalAmount)}</strong>
                    </div>
                  </>
                )}
              </State>
              <FormError error={error} />
              {cart.data.data.unavailableCount > 0 && (
                <p role="alert">Có sản phẩm hết hàng hoặc không đủ tồn. Hãy chỉnh lại giỏ hàng.</p>
              )}
              <button
                className="button"
                disabled={
                  busy ||
                  !chosen ||
                  dirty ||
                  !quote.data ||
                  quote.isFetching ||
                  !!quote.error ||
                  cart.data.data.unavailableCount > 0
                }
              >
                {busy ? 'Đang đặt hàng…' : 'Xác nhận đặt hàng'}
                <ArrowRight size={19} />
              </button>
            </aside>
          </form>
        ) : (
          <div className="state">
            <p>Giỏ hàng trống.</p>
            <Link to="/products" className="button">
              Tiếp tục mua sắm
            </Link>
          </div>
        )}
      </State>
      {editor && (
        <AddressForm
          close={() => setEditor(false)}
          onSaved={(address) => setAddressId(address._id)}
        />
      )}
    </div>
  );
}

function ReviewForm({ order, close }: { order: Order; close: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { notify } = useSession();
  const client = useQueryClient();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('/reviews', 'POST', {
        productId: f.get('productId'),
        rating: Number(f.get('rating')),
        title: f.get('title'),
        comment: f.get('comment'),
      });
      await Promise.all([
        client.invalidateQueries({ queryKey: ['my-reviews'] }),
        client.invalidateQueries({ queryKey: ['product-reviews'] }),
        client.invalidateQueries({ queryKey: ['review-summary'] }),
      ]);
      notify('Cảm ơn bạn đã chia sẻ trải nghiệm.');
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title="Chia sẻ trải nghiệm" close={close}>
      <form onSubmit={submit}>
        <label>
          Sản phẩm
          <select name="productId">
            {order.items.map((i) => (
              <option value={i.productId} key={i.productId}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Số sao
          <select name="rating" defaultValue="5">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} sao
              </option>
            ))}
          </select>
        </label>
        <label>
          Tiêu đề
          <input name="title" minLength={3} maxLength={120} required />
        </label>
        <label>
          Cảm nhận của bạn
          <textarea name="comment" minLength={10} maxLength={2000} rows={4} required />
        </label>
        <FormError error={error} />
        <button className="button" disabled={busy}>
          {busy ? 'Đang gửi…' : 'Gửi đánh giá'}
        </button>
      </form>
    </Dialog>
  );
}
function OrderTrackingStepper({ status }: { status: string }) {
  if (status === 'CANCELLED') {
    return (
      <div className="order-tracking-stepper cancelled" aria-label="Tiến trình đơn hàng">
        <div className="stepper-step completed">
          <div className="stepper-icon-wrap">
            <Check size={16} strokeWidth={2.5} />
          </div>
          <span className="stepper-step-title">Đã đặt đơn</span>
        </div>
        <div className="stepper-step active">
          <div
            className="stepper-icon-wrap"
            style={{ background: '#b4233a', borderColor: '#b4233a' }}
          >
            <X size={16} />
          </div>
          <span className="stepper-step-title" style={{ color: '#b4233a' }}>
            Đã hủy đơn
          </span>
        </div>
      </div>
    );
  }
  const steps = [
    { key: 'placed', label: '1. Đặt hàng', isCompleted: true, isActive: status === 'PENDING' },
    {
      key: 'confirmed',
      label: '2. Xác nhận',
      isCompleted: ['CONFIRMED', 'SHIPPING', 'DELIVERED'].includes(status),
      isActive: status === 'CONFIRMED',
    },
    {
      key: 'shipping',
      label: '3. Đang giao',
      isCompleted: ['SHIPPING', 'DELIVERED'].includes(status),
      isActive: status === 'SHIPPING',
    },
    {
      key: 'delivered',
      label: '4. Đã nhận hàng',
      isCompleted: status === 'DELIVERED',
      isActive: status === 'DELIVERED',
    },
  ];
  return (
    <div className="order-tracking-stepper" aria-label="Tiến trình đơn hàng">
      {steps.map((s) => (
        <div
          key={s.key}
          className={`stepper-step ${s.isCompleted ? 'completed' : ''} ${s.isActive ? 'active' : ''}`}
        >
          <div className="stepper-icon-wrap">
            {s.isCompleted ? <Check size={16} strokeWidth={2.5} /> : <Clock size={16} />}
          </div>
          <span className="stepper-step-title">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
export function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const query = useQueryClient();
  const [cancel, setCancel] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const order = useQuery({ queryKey: ['order', id], queryFn: () => api<Order>(`/orders/${id}`) });
  const payment = useQuery({
    queryKey: ['payment', id],
    queryFn: () => api<Payment>(`/payments/orders/${id}`),
    refetchInterval: (q) =>
      q.state.data?.data.status === 'PENDING'
        ? 5000
        : ['REQUESTED', 'PROCESSING'].includes(q.state.data?.data.refundStatus || '')
          ? 10000
          : false,
  });
  const shipment = useQuery({
    queryKey: ['shipment', id],
    queryFn: () => api<Shipment>(`/shipping/me/orders/${id}`),
  });
  const o = order.data?.data;
  const cancelOrder = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`/orders/${id}/cancel`, 'PATCH');
      await Promise.all(
        [
          ['order-summary'],
          ['order', id],
          ['orders'],
          ['payment', id],
          ['shipment', id],
          ['products'],
          ['product'],
          ['home-products'],
        ].map((queryKey) => query.invalidateQueries({ queryKey })),
      );
      setCancel(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell order-detail">
      <Link className="text-link" to="/account?tab=orders">
        <ChevronLeft size={17} />
        Đơn hàng của tôi
      </Link>
      {(location.state as { placed?: boolean } | null)?.placed && (
        <div className="success-note" role="status">
          <Check />
          Đặt hàng thành công. Cảm ơn lựa chọn của bạn.
        </div>
      )}
      <FormError error={(location.state as { paymentError?: string } | null)?.paymentError || ''} />
      <State loading={order.isLoading} error={order.error} retry={() => order.refetch()}>
        {o && (
          <>
            <PageHeading
              kicker={`BC / ${date(o.createdAt)}`}
              title={`Đơn #${o._id.slice(-8).toUpperCase()}`}
            >
              <CustomerOrderStatus order={o} />
            </PageHeading>
            {!(
              o.status === 'PENDING' &&
              o.paymentMethod !== 'COD' &&
              payment.data?.data.status !== 'PAID'
            ) && <OrderTrackingStepper status={o.status} />}
            <div className="checkout-layout">
              <section>
                {o.status === 'DELIVERED' && (
                  <div className="order-delivered-banner">
                    <div className="delivered-banner-content">
                      <div className="banner-star-badge">★</div>
                      <div>
                        <h4>Đơn hàng đã được giao thành công!</h4>
                        <p>
                          Bạn thấy thiết bị thế nào? Hãy chia sẻ đánh giá để giúp những khách hàng
                          khác nhé.
                        </p>
                      </div>
                    </div>
                    <button className="button small" onClick={() => setReview(true)}>
                      Đánh giá sản phẩm <ArrowUpRight size={15} />
                    </button>
                  </div>
                )}
                <article className="order-card">
                  {o.items.map((i) => (
                    <p key={i.productId}>
                      <Link to={`/products/${i.productId}`}>
                        {i.name} × {i.quantity}
                      </Link>
                      <strong>{money(i.subtotal)}</strong>
                    </p>
                  ))}
                  <div className="order-card-bottom">
                    <span>
                      Giảm giá: {money(o.discountAmount || 0)} · Phí giao hàng:{' '}
                      {money(o.shippingFee || 0)}
                    </span>
                    <strong>Tổng: {money(o.totalAmount)}</strong>
                  </div>
                </article>
                <h2 className="icon-heading">
                  <Truck size={22} aria-hidden="true" />
                  Hành trình đơn hàng
                </h2>
                {shipment.isLoading ? (
                  <State loading />
                ) : shipment.error ? (
                  <div className="subtle-box">
                    {shipment.error instanceof ApiError && shipment.error.status === 404 ? (
                      'Chưa có vận đơn. Đơn hàng sẽ được cập nhật khi bàn giao cho đơn vị vận chuyển.'
                    ) : (
                      <>
                        <p>{shipment.error.message}</p>
                        <button className="text-link" onClick={() => shipment.refetch()}>
                          Thử lại
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  shipment.data && (
                    <article className="subtle-box">
                      <Badge status={shipment.data.data.status} />
                      <p>
                        {shipment.data.data.carrier} · {shipment.data.data.trackingCode}
                      </p>
                      {shipment.data.data.events?.map((h, i) => (
                        <p key={i}>
                          <small>{new Date(h.createdAt).toLocaleString('vi-VN')} · </small>
                          <Badge status={h.toStatus} />
                          {h.note && ` · ${h.note}`}
                        </p>
                      ))}
                    </article>
                  )
                )}
              </section>
              <aside className="summary">
                <h2 className="icon-heading">
                  <MapPin size={22} aria-hidden="true" />
                  Thông tin giao hàng
                </h2>
                <p>
                  <strong>{o.shippingAddress.fullName}</strong>
                  <br />
                  {o.shippingAddress.phone}
                  <br />
                  {o.shippingAddress.detail}
                  <br />
                  {o.shippingAddress.ward}, {o.shippingAddress.province}
                </p>
                <hr />
                <p>
                  {o.paymentMethod === 'SEPAY'
                    ? 'Thanh toán SePay'
                    : o.paymentMethod === 'VNPAY'
                      ? 'Thanh toán VNPAY (cũ)'
                      : 'Thanh toán khi nhận hàng (COD)'}
                </p>
                {o.paymentMethod === 'SEPAY' && o.status !== 'CANCELLED' && (
                  <SepayAction orderId={o._id} paid={payment.data?.data.status === 'PAID'} />
                )}
                {o.paymentMethod === 'VNPAY' && o.status !== 'CANCELLED' && (
                  <VnpayAction orderId={o._id} paid={payment.data?.data.status === 'PAID'} />
                )}
                {payment.data ? (
                  <PaymentBadge status={payment.data.data.status} />
                ) : payment.isLoading ? (
                  <p>Đang tải thanh toán…</p>
                ) : (
                  <p className="muted">Chưa tải được trạng thái thanh toán.</p>
                )}
                {['PENDING', 'CONFIRMED'].includes(o.status) &&
                  ['PENDING', 'PAID'].includes(payment.data?.data.status || '') &&
                  (!shipment.data ||
                    ['READY', 'CANCELLED'].includes(shipment.data.data.status)) && (
                    <button
                      className="button outline"
                      data-tone="danger"
                      onClick={() => setCancel(true)}
                    >
                      Hủy đơn hàng
                    </button>
                  )}
                {payment.data && (
                  <>
                    <RefundStatus payment={payment.data.data} detailed />
                    <RefundRecipient payment={payment.data.data} />
                  </>
                )}
                {['CANCELLED', 'DELIVERED', 'RETURNED'].includes(o.status) && (
                  <ReorderButton orderId={o._id} />
                )}
                {o.status === 'DELIVERED' && (
                  <Link className="button outline" to={'/account?tab=support&orderId=' + o._id}>
                    Yêu cầu đổi trả / bảo hành
                  </Link>
                )}
                {o.status === 'DELIVERED' && (
                  <button className="button" onClick={() => setReview(true)}>
                    Viết đánh giá <ArrowUpRight size={17} />
                  </button>
                )}
              </aside>
            </div>
          </>
        )}
      </State>
      {cancel && (
        <Dialog title="Hủy đơn hàng?" close={() => setCancel(false)}>
          <p>Hủy đơn trước khi bàn giao. Tiền đã thanh toán chưa tự hoàn.</p>
          <FormError error={error} />
          <button className="button danger" disabled={busy} onClick={cancelOrder}>
            {busy ? 'Đang hủy…' : 'Xác nhận hủy'}
          </button>
        </Dialog>
      )}
      {review && o && <ReviewForm order={o} close={() => setReview(false)} />}
    </div>
  );
}
