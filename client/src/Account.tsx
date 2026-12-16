import { CustomerOrders } from './CustomerOrders';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  UserRound,
  Bell,
  MessageCircle,
  MapPin,
  Package,
  Plus,
  Star,
} from 'lucide-react';
import { api } from './api';
import { useSession } from './context';
import { Badge, Dialog, FormError, PageHeading, Pagination, State } from './components';
import type { Address, Review, ReviewPage } from './types';
import { ReviewEditor } from './ReviewEditor';
import { ProfileSettings } from './AccountExtras';
import { CustomerServices } from './CustomerServices';
import { StaffApplicationForm } from './StaffApplications';
import { withViewTransition } from './viewTransition';
import { AddressForm } from './pages/AddressForm';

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
