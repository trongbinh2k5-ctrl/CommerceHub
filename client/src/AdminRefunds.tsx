import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, money, date } from './api';
import { FormError, Pagination, State } from './components';
import { RefundConfirmation, RefundStatus } from './RefundStatus';
import type { Payment } from './types';
import type { RefundBank } from './RefundRecipient';
type RefundRow = Payment & { customerName: string; refundRecipient?: RefundBank | null };
export function AdminRefunds() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState('pending'),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState(params.get('order') || ''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [copied, setCopied] = useState('');
  const cache = useQueryClient();
  const refunds = useQuery({
    queryKey: ['admin-refunds', status, page],
    queryFn: () => api<RefundRow[]>('/admin/payments/refunds?status=' + status + '&page=' + page),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
  });
  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Đã sao chép ' + label + '.');
    } catch {
      setError('Không sao chép được. Hãy chọn và sao chép nội dung bên dưới.');
    }
  };
  const start = async (id: string) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api('/admin/payments/orders/' + id + '/refund-start', 'POST');
      await cache.invalidateQueries();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <h1>Hoàn tiền</h1>
      <label>
        Trạng thái
        <select
          aria-label="Trạng thái"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
            setSelected('');
            setError('');
          }}
        >
          <option value="pending">Chưa hoàn</option>
          <option value="PROCESSING">Đang xử lý</option>
          <option value="COMPLETED">Đã hoàn tiền</option>
        </select>
      </label>
      <FormError error={error} />
      {copied && <p role="status">{copied}</p>}
      <State loading={refunds.isLoading} error={refunds.error} retry={() => refunds.refetch()}>
        {refunds.data && !refunds.data.data.length ? (
          <p className="subtle-box">Không có khoản hoàn tiền.</p>
        ) : (
          refunds.data?.data.map((p) => (
            <article className="order-card admin-refund-card" key={p._id}>
              <div className="order-card-top">
                <strong>
                  #{p.orderId.slice(-8).toUpperCase()} · {p.customerName}
                </strong>
                <strong>{money(p.amount)}</strong>
              </div>
              <p>
                {p.refundStatus === 'COMPLETED'
                  ? 'Đã hoàn tiền'
                  : p.refundStatus === 'PROCESSING'
                    ? 'Đang xử lý'
                    : p.refundRecipient
                      ? 'Chờ xử lý'
                      : 'Chờ khách gửi tài khoản'}{' '}
                · {date(p.refundRequestedAt || '')}
              </p>
              <button
                className="button outline small"
                aria-expanded={selected === p._id || selected === p.orderId}
                disabled={busy}
                onClick={() => {
                  const opening = selected !== p._id && selected !== p.orderId;
                  setSelected(opening ? p._id : '');
                  setError('');
                  setCopied('');
                  if (opening && p.refundStatus === 'REQUESTED' && p.refundRecipient)
                    void start(p.orderId);
                }}
              >
                {p.refundStatus === 'COMPLETED' ? 'Xem khoản hoàn' : 'Xử lý hoàn tiền'}
              </button>
              {(selected === p._id || selected === p.orderId) && (
                <div className="refund-workspace">
                  {p.refundRecipient ? (
                    <>
                      <dl>
                        <dt>Ngân hàng</dt>
                        <dd>{p.refundRecipient.bankName}</dd>
                        <dt>Số tài khoản</dt>
                        <dd>
                          {p.refundStatus === 'REQUESTED'
                            ? '•••• ' + p.refundRecipient.accountNumber.slice(-4)
                            : p.refundRecipient.accountNumber}
                        </dd>
                        <dt>Chủ tài khoản</dt>
                        <dd>{p.refundRecipient.accountHolder}</dd>
                        <dt>Nội dung chuyển khoản</dt>
                        <dd>HOAN BC {p.orderId.slice(-8).toUpperCase()}</dd>
                      </dl>
                      <div className="inline-actions">
                        <button
                          disabled={p.refundStatus !== 'PROCESSING'}
                          onClick={() => copy(p.refundRecipient!.accountNumber, 'số tài khoản')}
                        >
                          Sao chép STK
                        </button>
                        <button
                          disabled={p.refundStatus !== 'PROCESSING'}
                          onClick={() => copy(String(p.amount), 'số tiền')}
                        >
                          Sao chép số tiền
                        </button>
                        <button
                          disabled={p.refundStatus !== 'PROCESSING'}
                          onClick={() =>
                            copy('HOAN BC ' + p.orderId.slice(-8).toUpperCase(), 'nội dung')
                          }
                        >
                          Sao chép nội dung
                        </button>
                      </div>
                    </>
                  ) : (
                    <p>Khách cần gửi thông tin trong chi tiết đơn hàng.</p>
                  )}
                  {p.refundStatus === 'REQUESTED' && p.refundRecipient && (
                    <button
                      className="button small"
                      disabled={busy}
                      onClick={() => start(p.orderId)}
                    >
                      Tiếp nhận hoàn tiền
                    </button>
                  )}
                  {p.refundStatus === 'PROCESSING' && (
                    <RefundConfirmation
                      payment={p}
                      orderId={p.orderId}
                      expanded
                      onComplete={() => setCopied('Đã xác nhận hoàn tiền.')}
                    />
                  )}
                  {p.refundStatus === 'COMPLETED' && <RefundStatus payment={p} detailed />}
                </div>
              )}
            </article>
          ))
        )}
      </State>
      <Pagination page={page} totalPages={refunds.data?.pagination?.totalPages} onPage={setPage} />
    </>
  );
}
