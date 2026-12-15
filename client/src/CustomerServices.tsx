import { Send, CheckCheck, ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, date } from './api';
import { useSession } from './context';
import { State, FormError, Pagination } from './components';
import type { Order } from './types';
export const supportStatus: Record<string, string> = {
  PENDING: 'Chờ tiếp nhận',
  APPROVED: 'Đã chấp nhận',
  IN_PROGRESS: 'Đang xử lý',
  REJECTED: 'Không chấp nhận',
  RESOLVED: 'Đã giải quyết',
};
export function CustomerServices({ tab }: { tab: 'support' | 'notifications' }) {
  const cache = useQueryClient();
  const { user, notify } = useSession();
  const [params] = useSearchParams();
  const [page, setPage] = useState(1);
  const [orderId, setOrderId] = useState(params.get('orderId') || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const items = useQuery({
    queryKey: [tab, user?.id, page],
    queryFn: () =>
      api<any[]>('/' + (tab === 'support' ? 'support' : 'notifications') + '?page=' + page),
    refetchInterval: 30000,
  });
  const orders = useQuery({
    queryKey: ['orders', user?.id],
    queryFn: () => api<Order[]>('/orders'),
    enabled: tab === 'support',
  });
  const selected = orders.data?.data.find((o) => o._id === orderId && o.status === 'DELIVERED');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    const form = e.currentTarget;
    try {
      await api('/support', 'POST', {
        orderId,
        productId: f.get('productId'),
        quantity: Number(f.get('quantity')),
        type: f.get('type'),
        reason: f.get('reason'),
        images: String(f.get('images') || '')
          .split('\n')
          .map((v) => v.trim())
          .filter(Boolean),
      });
      form.reset();
      setOrderId('');
      await items.refetch();
      notify('Đã gửi yêu cầu. Cửa hàng sẽ phản hồi trong tài khoản.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <h2>{tab === 'support' ? 'Đổi trả & bảo hành' : 'Thông báo của bạn'}</h2>
      <FormError error={error} />
      {tab === 'support' ? (
        <details className="subtle-box" open={!!params.get('orderId')}>
          <summary>Gửi yêu cầu sau mua</summary>
          <p>
            Chọn sản phẩm trong đơn đã giao. Điều kiện xử lý theo{' '}
            <Link to="/policies/returns">chính sách cửa hàng</Link>; gửi yêu cầu chưa đồng nghĩa đã
            được duyệt hay hoàn tiền.
          </p>
          <form onSubmit={submit}>
            <label>
              Đơn hàng đã giao
              <select value={orderId} onChange={(e) => setOrderId(e.target.value)} required>
                <option value="">Chọn đơn hàng</option>
                {orders.data?.data
                  .filter((o) => o.status === 'DELIVERED')
                  .map((o) => (
                    <option key={o._id} value={o._id}>
                      #{o._id.slice(-8)} · {date(o.createdAt)}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Sản phẩm
              <select key={orderId} name="productId" required disabled={!selected}>
                {selected?.items.map((i) => (
                  <option key={i.productId} value={i.productId}>
                    {i.name} (đã mua {i.quantity})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Loại yêu cầu
              <select name="type">
                <option value="RETURN">Đổi trả</option>
                <option value="WARRANTY">Bảo hành</option>
              </select>
            </label>
            <label>
              Số lượng
              <input name="quantity" type="number" min={1} max={99} defaultValue={1} required />
            </label>
            <label>
              Mô tả vấn đề
              <textarea name="reason" minLength={10} maxLength={3000} rows={4} required />
            </label>
            <label>
              Đường dẫn ảnh minh chứng (tối đa 5, mỗi dòng một URL)
              <textarea name="images" rows={3} maxLength={10000} />
            </label>
            <button className="button" disabled={busy || !selected}>
              <Send size={16} aria-hidden="true" />
              Gửi yêu cầu
            </button>
          </form>
        </details>
      ) : (
        <button
          className="button outline small"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await api('/notifications/read', 'PATCH');
              await Promise.all([
                items.refetch(),
                cache.invalidateQueries({ queryKey: ['header-notifications'] }),
              ]);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <CheckCheck size={16} aria-hidden="true" />
          Đánh dấu đã đọc
        </button>
      )}
      <State
        loading={items.isLoading}
        error={items.error}
        retry={() => items.refetch()}
        empty={!items.data?.data.length}
      >
        {items.data?.data.map((r) => (
          <article className="order-card" key={r._id}>
            {tab === 'support' ? (
              <>
                <strong>
                  {r.productId?.name || 'Sản phẩm trong đơn hàng'} ·{' '}
                  {r.type === 'RETURN' ? 'Đổi trả' : 'Bảo hành'}
                </strong>
                <p>
                  {supportStatus[r.status]} · {date(r.createdAt)}
                </p>
                <p>{r.reason}</p>
                {r.response && (
                  <div className="subtle-box">
                    <strong>Phản hồi cửa hàng</strong>
                    <p>{r.response}</p>
                  </div>
                )}
                {r.events?.map((v: any, i: number) => (
                  <p key={i}>
                    <small>
                      {new Date(v.createdAt).toLocaleString('vi-VN')} · {supportStatus[v.status]} ·{' '}
                      {v.note}
                    </small>
                  </p>
                ))}
              </>
            ) : (
              <>
                <strong>
                  {r.title}
                  {!r.readAt ? ' · Mới' : ''}
                </strong>
                <p>{r.message}</p>
                <small>{new Date(r.createdAt).toLocaleString('vi-VN')}</small>
                <p>
                  <Link
                    className="text-link"
                    to={r.href}
                    onClick={() => {
                      if (!r.readAt)
                        void api('/notifications/' + r._id + '/read', 'PATCH')
                          .then(() =>
                            Promise.all([
                              cache.invalidateQueries({ queryKey: ['header-notifications'] }),
                              cache.invalidateQueries({ queryKey: ['notifications'] }),
                            ]),
                          )
                          .catch(() => {});
                    }}
                  >
                    Xem chi tiết
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </p>
              </>
            )}
          </article>
        ))}
      </State>
      <Pagination page={page} totalPages={items.data?.pagination?.totalPages} onPage={setPage} />
    </>
  );
}
