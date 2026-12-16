import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, ChevronLeft, Minus, Plus, Star, Zap } from 'lucide-react';
import { api, money, saveBuyNowIntent } from '../api';
import { useSession } from '../context';
import { FormError, Pagination, State } from '../components';
import type { Product, ReviewPage } from '../types';
import { ProductGallery, ProductInformation } from '../ProductDetails';

export function ProductDetail() {
  const { id } = useParams();
  const { user, notify } = useSession();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reviewPage, setReviewPage] = useState(1);
  useEffect(() => {
    setQuantity(1);
    setError('');
    setReviewPage(1);
  }, [id]);
  const product = useQuery({
    queryKey: ['product', id],
    queryFn: () => api<Product>(`/products/${id}`),
  });
  const reviews = useQuery({
    queryKey: ['product-reviews', id, reviewPage],
    queryFn: () => api<ReviewPage>(`/reviews/products/${id}?page=${reviewPage}`),
  });
  const reviewPages = reviews.data?.data.pagination?.totalPages;
  useEffect(() => {
    if (reviewPages !== undefined && reviewPage > Math.max(1, reviewPages))
      setReviewPage(Math.max(1, reviewPages));
  }, [reviewPages, reviewPage]);
  const summary = useQuery({
    queryKey: ['review-summary', id],
    queryFn: () =>
      api<{ totalReviews: number; averageRating: number }>(`/reviews/products/${id}/summary`),
  });
  const p = product.data?.data;
  const add = async (goCheckout = false) => {
    if (!user) {
      if (goCheckout && id) {
        saveBuyNowIntent({ productId: id, quantity, name: p?.name });
        notify('Đăng nhập để tiếp tục mua ngay.');
        navigate('/login', { state: { from: '/checkout', buyNowName: p?.name } });
      } else {
        navigate('/login', { state: { from: `/products/${id}` } });
      }
      return;
    }
    if (user.role !== 'CUSTOMER') {
      const msg =
        'Chức năng mua hàng dành cho tài khoản khách hàng. Vui lòng dùng tài khoản khách hàng để đặt mua.';
      setError(msg);
      notify(msg);
      return;
    }
    setBusy(true);
    setError('');
    try {
      await api('/cart/items', 'POST', { productId: id, quantity });
      await client.invalidateQueries({ queryKey: ['cart'] });
      if (goCheckout) {
        navigate('/checkout');
      } else {
        notify('Đã thêm thiết bị vào giỏ hàng.');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const invalidQty =
    !Number.isInteger(quantity) || quantity < 1 || !p || quantity > Math.min(99, p.stock);
  return (
    <div className="shell detail-page">
      <Link to="/products" className="text-link">
        <ChevronLeft size={16} />
        Bộ sưu tập
      </Link>
      <State loading={product.isLoading} error={product.error} retry={() => product.refetch()}>
        {p && (
          <>
            <div className="detail-grid">
              <ProductGallery product={p} />
              <div className="detail-copy">
                <span className="eyebrow">
                  {p.sku} /{' '}
                  {typeof p.categoryId === 'object' ? p.categoryId?.name || 'THIẾT BỊ' : 'THIẾT BỊ'}
                </span>
                <h1>{p.name}</h1>
                <div className="rating">
                  <Star size={16} />
                  {summary.data?.data.averageRating || '—'}
                  <span>({summary.data?.data.totalReviews || 0} đánh giá)</span>
                </div>
                <p className="detail-price">{p.price > 0 ? money(p.price) : 'Liên hệ báo giá'}</p>
                <p className="description">
                  {p.description || 'Thông tin chi tiết đang được cập nhật.'}
                </p>
                {p.price === 0 && (
                  <p className="catalog-price-note">
                    Giá bán và hàng thực tế đang được xác nhận.{' '}
                    <Link to="/contact">Liên hệ cửa hàng</Link>
                  </p>
                )}
                <div
                  className={`stock stock-badge ${p.stock > 0 ? (p.stock <= 5 ? 'low-stock' : 'in-stock') : 'out-stock'}`}
                >
                  <span className="live-dot" />
                  <strong>
                    {p.stock > 0
                      ? p.stock <= 5
                        ? `Chỉ còn ${p.stock} sản phẩm (Sắp hết)`
                        : `Còn ${p.stock} sản phẩm sẵn sàng giao`
                      : 'Tạm hết hàng'}
                  </strong>
                </div>
                {p.stock > 0 && p.price > 0 && (
                  <div className="buy-row">
                    <div className="quantity-controls">
                      <div className="quantity-stepper">
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Giảm số lượng"
                          disabled={busy || p.stock < 1 || quantity <= 1}
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          aria-label="Số lượng"
                          type="number"
                          min="1"
                          max={Math.max(1, Math.min(99, p.stock))}
                          disabled={p.stock < 1}
                          value={quantity}
                          onChange={(e) => setQuantity(Number(e.target.value))}
                        />
                        <button
                          type="button"
                          className="qty-btn"
                          aria-label="Tăng số lượng"
                          disabled={busy || p.stock < 1 || quantity >= Math.min(99, p.stock)}
                          onClick={() => setQuantity((q) => Math.min(Math.min(99, p.stock), q + 1))}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="button outline detail-cart-btn"
                      disabled={busy || invalidQty}
                      onClick={() => void add(false)}
                    >
                      {busy ? 'Đang thêm…' : 'Thêm vào giỏ'}
                      <ArrowUpRight size={19} />
                    </button>
                    <button
                      type="button"
                      className="button buy-now-primary"
                      disabled={busy || invalidQty}
                      onClick={() => void add(true)}
                    >
                      <Zap size={18} />
                      {busy ? 'Đang xử lý…' : 'Mua ngay'}
                    </button>
                  </div>
                )}
                {!!user && user.role !== 'CUSTOMER' && p.stock > 0 && p.price > 0 && (
                  <p className="role-buy-note">
                    Bạn đang đăng nhập tài khoản nhân viên/quản trị — dùng tài khoản khách hàng để
                    đặt mua.
                  </p>
                )}
                <button
                  className={
                    p.stock < 1 || p.price <= 0
                      ? 'button product-inquiry'
                      : 'button outline small product-inquiry'
                  }
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('chat-product', { detail: { productId: p._id } }),
                    )
                  }
                >
                  Hỏi về sản phẩm
                </button>
                <FormError error={error} />
                <div className="detail-notes">
                  <span>
                    <Check size={16} />
                    Thanh toán khi nhận hàng (COD)
                  </span>
                  <span>
                    <Check size={16} />
                    Theo dõi trạng thái trong tài khoản
                  </span>
                </div>
              </div>
            </div>
            <ProductInformation product={p} />
            <section className="reviews-section">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">TỪ NGƯỜI ĐÃ TRẢI NGHIỆM</span>
                  <h2>Đánh giá sản phẩm.</h2>
                </div>
                <span>{summary.data?.data.totalReviews || 0} đánh giá</span>
              </div>
              <State
                loading={reviews.isLoading}
                error={reviews.error}
                retry={() => reviews.refetch()}
                empty={!reviews.data?.data.items.length}
              >
                <div className="review-grid">
                  {reviews.data?.data.items.map((r) => (
                    <article key={r._id} className="review">
                      <span>
                        {'★'.repeat(r.rating)}
                        {'☆'.repeat(5 - r.rating)}
                      </span>
                      <h3>{r.title}</h3>
                      <p>{r.comment}</p>
                      <small>Đã mua hàng</small>
                    </article>
                  ))}
                </div>
              </State>
              <Pagination
                page={reviewPage}
                totalPages={reviews.data?.data.pagination?.totalPages}
                onPage={setReviewPage}
              />
              <p className="muted">Bạn có thể viết đánh giá từ đơn hàng sau khi nhận sản phẩm.</p>
            </section>
          </>
        )}
      </State>
    </div>
  );
}
