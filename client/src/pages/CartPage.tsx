import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ArrowUpRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { api, money } from '../api';
import { useSession } from '../context';
import { FormError, PageHeading, State } from '../components';
import type { Cart, PublicCoupon } from '../types';
import { ProductImage } from '../components';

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
