import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Plus, Tag } from 'lucide-react';
import { api, money } from '../api';
import { useSession } from '../context';
import { FormError, PageHeading, State } from '../components';
import type { Address, Cart, Order, PublicCoupon } from '../types';
import { openSepay } from '../Sepay';
import { AddressForm } from './AddressForm';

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
