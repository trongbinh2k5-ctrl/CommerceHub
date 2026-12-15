import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import { useSession } from './context';
import { State, FormError, Dialog, Pagination } from './components';
import { supportStatus } from './CustomerServices';
import { ExcelTools } from './ExcelTools';
export function AdminWorkflow({ section }: { section: 'support' | 'inventory' }) {
  const { notify } = useSession();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [action, setAction] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const data = useQuery({
    queryKey: ['admin-workflow', section, page, status],
    queryFn: () =>
      api<any[]>('/admin/' + section + '?page=' + page + (status ? '&status=' + status : '')),
  });
  const transitions: Record<string, string[]> = {
    PENDING: ['APPROVED', 'REJECTED'],
    APPROVED: ['IN_PROGRESS', 'RESOLVED'],
    IN_PROGRESS: ['RESOLVED'],
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    try {
      await api('/admin/support/' + action._id, 'PATCH', {
        status: f.get('status'),
        response: f.get('response'),
      });
      setAction(null);
      await data.refetch();
      notify('Đã cập nhật và thông báo cho khách hàng.');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <h1>{section === 'support' ? 'Đổi trả & bảo hành' : 'Lịch sử tồn kho'}</h1>
      <FormError error={error} />
      {section === 'inventory' && (
        <ExcelTools kind="inventory" ids={(data.data?.data || []).map((r) => r._id)} allowImport />
      )}
      {section === 'support' && (
        <label>
          Lọc trạng thái
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            {Object.entries(supportStatus).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      )}
      <State
        loading={data.isLoading}
        error={data.error}
        retry={() => data.refetch()}
        empty={!data.data?.data.length}
      >
        {section === 'support' ? (
          data.data?.data.map((r) => (
            <article className="order-card" key={r._id}>
              <h3>
                {r.productId?.name || 'Sản phẩm'} · {r.type === 'RETURN' ? 'Đổi trả' : 'Bảo hành'}
              </h3>
              <p>
                {r.userId?.fullName} · {r.userId?.email} · Đơn #{String(r.orderId).slice(-8)}
              </p>
              <p>
                {supportStatus[r.status]} · Số lượng: {r.quantity}
              </p>
              <p>{r.reason}</p>
              {r.images?.map((url: string, i: number) => (
                <p key={url}>
                  <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">
                    Ảnh minh chứng {i + 1}
                  </a>
                </p>
              ))}
              {r.response && (
                <p>
                  <strong>Phản hồi:</strong> {r.response}
                </p>
              )}
              {transitions[r.status]?.length && (
                <button className="button outline small" onClick={() => setAction(r)}>
                  Xử lý yêu cầu
                </button>
              )}
            </article>
          ))
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Thời gian</th>
                  <th>Sản phẩm</th>
                  <th>Thay đổi</th>
                  <th>Trước / Sau</th>
                  <th>Người thực hiện</th>
                  <th>Lý do</th>
                </tr>
              </thead>
              <tbody>
                {data.data?.data.map((r) => (
                  <tr key={r._id}>
                    <td>{new Date(r.createdAt).toLocaleString('vi-VN')}</td>
                    <td>
                      {r.productId?.name}
                      <small>{r.productId?.sku}</small>
                    </td>
                    <td>
                      {r.delta > 0 ? '+' : ''}
                      {r.delta}
                    </td>
                    <td>
                      {r.before} → {r.after}
                    </td>
                    <td>{r.actorId?.fullName || 'Hệ thống'}</td>
                    <td>{r.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </State>
      <Pagination page={page} totalPages={data.data?.pagination?.totalPages} onPage={setPage} />
      {action && (
        <Dialog title="Xử lý yêu cầu sau mua" close={() => setAction(null)}>
          <p>
            Việc đóng yêu cầu chỉ ghi nhận kết quả xử lý. Thanh toán hoàn tiền cần được thực hiện và
            đối soát thực tế.
          </p>
          <form onSubmit={submit}>
            <label>
              Trạng thái
              <select name="status">
                {transitions[action.status].map((s) => (
                  <option key={s} value={s}>
                    {supportStatus[s]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Phản hồi cho khách hàng
              <textarea name="response" rows={5} maxLength={3000} required />
            </label>
            <FormError error={error} />
            <button className="button" disabled={busy}>
              Lưu phản hồi
            </button>
          </form>
        </Dialog>
      )}
    </>
  );
}
