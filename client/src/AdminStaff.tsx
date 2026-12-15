import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './api';
import { Dialog, FormError, Pagination, State } from './components';
import { useSession } from './context';
import { AdminStaffApplications } from './StaffApplications';
import { ExcelTools } from './ExcelTools';

type StaffRow = {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  isActive: boolean;
  emailVerifiedAt?: string;
  mustChangePassword?: boolean;
  temporaryPasswordExpiresAt?: string;
};
type Credential = {
  user: { id: string; fullName: string; email: string };
  temporaryPassword: string;
  expiresAt: string;
};
type Pending = { user: StaffRow; kind: 'reset' | 'status' | 'role' };
export function AdminStaff() {
  const [search, setSearch] = useState(''),
    [role, setRole] = useState(''),
    [page, setPage] = useState(1),
    [create, setCreate] = useState(false),
    [pending, setPending] = useState<Pending | null>(null),
    [credential, setCredential] = useState<Credential | null>(null);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const { notify } = useSession();
  const query = useQueryClient();
  const users = useQuery({
    queryKey: ['admin-users', page, search, role],
    queryFn: () =>
      api<StaffRow[]>(
        `/admin/users?page=${page}&search=${encodeURIComponent(search)}${role ? '&role=' + role : ''}`,
      ),
  });
  const refresh = async () => {
    await Promise.all([
      query.invalidateQueries({ queryKey: ['admin-users'] }),
      query.invalidateQueries({ queryKey: ['admin-audit'] }),
    ]);
  };
  const close = () => {
    if (!busy) {
      setCreate(false);
      setPending(null);
      setError('');
    }
  };
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const form = e.currentTarget,
      f = new FormData(form);
    try {
      if (create) {
        const r = await api<Credential>('/admin/users', 'POST', {
          fullName: f.get('fullName'),
          email: f.get('email'),
          phone: f.get('phone'),
          currentPassword: f.get('currentPassword'),
        });
        form.reset();
        setCredential(r.data);
        setCreate(false);
      } else if (pending?.kind === 'reset') {
        const r = await api<Credential>(
          `/admin/users/${pending.user._id}/temporary-password`,
          'POST',
          { reason: f.get('reason'), currentPassword: f.get('currentPassword') },
        );
        form.reset();
        setCredential(r.data);
        setPending(null);
      } else if (pending) {
        await api(
          `/admin/users/${pending.user._id}`,
          'PATCH',
          pending.kind === 'status'
            ? { isActive: !pending.user.isActive }
            : { role: pending.user.role === 'STAFF' ? 'CUSTOMER' : 'STAFF' },
        );
        setPending(null);
        notify('Đã cập nhật tài khoản và thu hồi các phiên cũ.');
      }
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="section-heading">
        <div>
          <h1>Quản lý tài khoản</h1>
          <p>Tạo nhân viên mới hoặc xét duyệt đăng ký từ khách hàng ở bên dưới.</p>
        </div>
        <button
          className="button"
          onClick={() => {
            setError('');
            setCreate(true);
          }}
        >
          Thêm nhân viên
        </button>
      </div>
      <ExcelTools
        kind="staff"
        ids={(users.data?.data || []).filter((u) => u.role === 'STAFF').map((u) => u._id)}
        filters={{ search }}
        allowImport
      />
      <div className="staff-filters">
        <label>
          Tìm tài khoản
          <input
            value={search}
            maxLength={100}
            placeholder="Họ tên hoặc email…"
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Vai trò
          <select
            aria-label="Lọc vai trò"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả</option>
            <option value="STAFF">Nhân viên</option>
            <option value="CUSTOMER">Khách hàng</option>
            <option value="ADMIN">Quản trị</option>
          </select>
        </label>
      </div>
      {!create && !pending && <FormError error={error} />}
      <State
        loading={users.isLoading}
        error={users.error}
        retry={() => users.refetch()}
        empty={!users.data?.data.length}
      >
        <div
          className="table-wrap"
          role="region"
          aria-label="Danh sách tài khoản, có thể cuộn ngang"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                <th>Họ tên</th>
                <th>Email</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.data?.data.map((u) => (
                <tr key={u._id}>
                  <td>
                    <strong>{u.fullName}</strong>
                    <small>{u.phone}</small>
                  </td>
                  <td>
                    {u.email}
                    <small>{u.emailVerifiedAt ? 'Đã xác minh email' : 'Chưa xác minh email'}</small>
                  </td>
                  <td>{u.role}</td>
                  <td>
                    {!u.isActive
                      ? 'Đã khóa'
                      : u.mustChangePassword
                        ? u.temporaryPasswordExpiresAt &&
                          new Date(u.temporaryPasswordExpiresAt).getTime() <= Date.now()
                          ? 'Mật khẩu tạm hết hạn'
                          : 'Cần đổi mật khẩu'
                        : 'Hoạt động'}
                  </td>
                  <td>
                    {u.role !== 'ADMIN' && (
                      <div className="table-actions">
                        <button
                          disabled={busy}
                          onClick={() => {
                            setError('');
                            setPending({ user: u, kind: 'status' });
                          }}
                        >
                          {u.isActive ? 'Khóa' : 'Mở khóa'}
                        </button>
                        {u.role === 'STAFF' && u.isActive && (
                          <button
                            disabled={busy}
                            onClick={() => {
                              setError('');
                              setPending({ user: u, kind: 'reset' });
                            }}
                          >
                            Cấp lại mật khẩu tạm
                          </button>
                        )}
                        <button
                          disabled={busy}
                          onClick={() => {
                            setError('');
                            setPending({ user: u, kind: 'role' });
                          }}
                        >
                          {u.role === 'STAFF' ? 'Thu hồi quyền nhân viên' : 'Cấp quyền nhân viên'}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </State>
      <Pagination page={page} totalPages={users.data?.pagination?.totalPages} onPage={setPage} />
      {(create || pending) && (
        <Dialog
          title={
            create
              ? 'Thêm nhân viên'
              : pending?.kind === 'reset'
                ? 'Cấp lại mật khẩu tạm'
                : 'Xác nhận thay đổi tài khoản'
          }
          close={close}
        >
          <form onSubmit={submit}>
            {create ? (
              <>
                <p>
                  Hệ thống tạo mật khẩu tạm ngẫu nhiên, chỉ hiển thị sau khi tạo thành công. Nhân
                  viên bắt buộc đổi mật khẩu trước khi làm việc.
                </p>
                <label>
                  Họ tên nhân viên
                  <input name="fullName" required maxLength={100} autoComplete="off" />
                </label>
                <label>
                  Email nhân viên
                  <input name="email" type="email" required maxLength={254} autoComplete="off" />
                </label>
                <label>
                  Số điện thoại (tùy chọn)
                  <input
                    name="phone"
                    type="tel"
                    pattern="0[0-9]{9}"
                    maxLength={10}
                    autoComplete="off"
                  />
                </label>
              </>
            ) : (
              <>
                <p>
                  <strong>{pending?.user.fullName}</strong> · {pending?.user.email}
                </p>
                {pending?.kind === 'reset' ? (
                  <>
                    <p>
                      Mật khẩu cũ và mọi phiên hiện tại sẽ bị thu hồi ngay. Mật khẩu mới có hạn 24
                      giờ và bắt buộc đổi trước khi làm việc.
                    </p>
                    <label>
                      Lý do cấp lại
                      <textarea name="reason" minLength={10} maxLength={500} rows={3} required />
                    </label>
                  </>
                ) : (
                  <p>
                    {pending?.kind === 'status'
                      ? pending.user.isActive
                        ? 'Khóa tài khoản này?'
                        : 'Mở khóa tài khoản này?'
                      : pending?.user.role === 'STAFF'
                        ? 'Thu hồi quyền nhân viên, chuyển về khách hàng?'
                        : 'Cấp quyền nhân viên? Người này phải đổi mật khẩu trước khi làm việc.'}{' '}
                    Các phiên đăng nhập hiện có sẽ bị thu hồi.
                  </p>
                )}
              </>
            )}
            {(create || pending?.kind === 'reset') && (
              <label>
                Mật khẩu hiện tại của admin
                <input
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={72}
                />
              </label>
            )}
            <FormError error={error} />
            <button className="button" disabled={busy}>
              {busy
                ? 'Đang xử lý…'
                : create
                  ? 'Tạo nhân viên'
                  : pending?.kind === 'reset'
                    ? 'Cấp mật khẩu tạm'
                    : 'Xác nhận thay đổi'}
            </button>
          </form>
        </Dialog>
      )}
      <AdminStaffApplications />
      {credential && <CredentialDialog credential={credential} close={() => setCredential(null)} />}
    </>
  );
}
function CredentialDialog({ credential, close }: { credential: Credential; close: () => void }) {
  const [show, setShow] = useState(false),
    [ack, setAck] = useState(false),
    [message, setMessage] = useState('');
  return (
    <Dialog title="Lưu thông tin đăng nhập tạm" close={close}>
      <div className="temporary-credential">
        <p>
          <strong>{credential.user.fullName}</strong>
          <br />
          {credential.user.email}
        </p>
        <p>
          Chỉ hiển thị trong lần này. Hãy chuyển riêng cho đúng nhân viên; hệ thống không gửi email
          và không lưu mật khẩu rõ.
        </p>
        <label>
          Mật khẩu tạm
          <input
            aria-label="Mật khẩu tạm"
            readOnly
            type={show ? 'text' : 'password'}
            value={credential.temporaryPassword}
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className="inline-actions">
          <button
            type="button"
            className="button outline small"
            aria-pressed={show}
            onClick={() => setShow(!show)}
          >
            {show ? 'Ẩn' : 'Hiện mật khẩu tạm'}
          </button>
          <button
            type="button"
            className="button outline small"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(credential.temporaryPassword);
                setMessage('Đã sao chép mật khẩu tạm.');
              } catch {
                setShow(true);
                setMessage('Không truy cập được clipboard. Bạn có thể chọn và sao chép thủ công.');
              }
            }}
          >
            Sao chép
          </button>
        </div>
        <p role="status">{message}</p>
        <p>
          Hết hạn: <strong>{new Date(credential.expiresAt).toLocaleString('vi-VN')}</strong>. Nhân
          viên phải đổi mật khẩu ngay sau khi đăng nhập.
        </p>
        <label className="checkbox-label">
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
          Tôi đã lưu thông tin để chuyển cho nhân viên.
        </label>
        <button className="button" disabled={!ack} onClick={close}>
          Đã lưu, đóng
        </button>
        <p className="muted">
          Đóng hoặc tải lại trang sẽ không xem lại được mật khẩu này. Nếu chưa lưu, dùng “Cấp lại
          mật khẩu tạm” để tạo mật khẩu mới.
        </p>
      </div>
    </Dialog>
  );
}

const actionLabels: Record<string, string> = {
  EXCEL_IMPORTED: 'Nhập dữ liệu Excel',
  STAFF_CREATED: 'Tạo nhân viên',
  STAFF_APPLICATION_SUBMITTED: 'Gửi đăng ký nhân viên',
  STAFF_APPLICATION_REVIEWED: 'Xét duyệt đăng ký nhân viên',
  ACCOUNT_UPDATED: 'Thay đổi tài khoản',
  TEMP_PASSWORD_ISSUED: 'Cấp mật khẩu tạm',
  PASSWORD_CHANGED: 'Đổi mật khẩu',
  PASSWORD_RESET: 'Khôi phục mật khẩu',
  PRODUCT_CREATED: 'Tạo sản phẩm',
  PRODUCT_UPDATED: 'Sửa sản phẩm',
  STOCK_ADJUSTED: 'Điều chỉnh kho',
  ORDER_UPDATED: 'Cập nhật đơn hàng',
  SHIPMENT_UPDATED: 'Cập nhật vận đơn',
  PAYMENT_CONFIRMED: 'Xác nhận thu COD',
  REFUND_STARTED: 'Tiếp nhận hoàn tiền',
  REFUND_CONFIRMED: 'Xác nhận hoàn tiền',
  SETTINGS_UPDATED: 'Cấu hình cửa hàng',
};
type AuditRow = {
  _id: string;
  actorId: { fullName: string; email: string } | null;
  action: string;
  targetType: string;
  targetId: string;
  summary: string;
  createdAt: string;
  changes: { field: string; before: unknown; after: unknown }[];
};
const displayValue = (v: unknown) =>
  v === null || v === undefined ? '—' : typeof v === 'boolean' ? (v ? 'Có' : 'Không') : String(v);
export function AdminAudit() {
  const [page, setPage] = useState(1),
    [action, setAction] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [target, setTarget] = useState('');
  const params = new URLSearchParams({
    page: String(page),
    ...(action ? { action } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    ...(target ? { targetId: target } : {}),
  });
  const items = useQuery({
    queryKey: ['admin-audit', params.toString()],
    queryFn: () => api<AuditRow[]>('/admin/audit?' + params),
  });
  return (
    <>
      <h1>Nhật ký quản trị</h1>
      <p>
        Tra cứu người thực hiện, thời gian và thay đổi đã lưu. Nhật ký không có chức năng sửa hoặc
        xóa trên giao diện.
      </p>
      <div className="audit-filters">
        <label>
          Hành động
          <select
            aria-label="Lọc hành động"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Tất cả hành động</option>
            {Object.entries(actionLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Từ ngày (UTC)
          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          Đến ngày (UTC)
          <input
            type="date"
            min={from}
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <label>
          ID đối tượng
          <input
            value={target}
            maxLength={80}
            onChange={(e) => {
              setTarget(e.target.value);
              setPage(1);
            }}
            placeholder="ID đầy đủ hoặc store"
          />
        </label>
      </div>
      <State
        loading={items.isLoading}
        error={items.error}
        retry={() => items.refetch()}
        empty={!items.data?.data.length}
      >
        <div className="audit-list">
          {items.data?.data.map((item) => (
            <article className="audit-card" key={item._id}>
              <div className="audit-card-heading">
                <strong>{actionLabels[item.action] || item.action}</strong>
                <time dateTime={item.createdAt}>
                  {new Date(item.createdAt).toLocaleString('vi-VN')}
                </time>
              </div>
              <p>
                {item.actorId?.fullName || 'Tài khoản không còn tồn tại'} · {item.actorId?.email}
              </p>
              <p>{item.summary}</p>
              <p className="muted">
                {item.targetType} · <code>{item.targetId}</code>
              </p>
              {item.changes.length > 0 && (
                <details>
                  <summary>Xem {item.changes.length} trường thay đổi</summary>
                  <dl>
                    {item.changes.map((c, i) => (
                      <div key={i}>
                        <dt>{c.field}</dt>
                        <dd>
                          <span>{displayValue(c.before)}</span>
                          <span aria-hidden="true"> → </span>
                          <strong>{displayValue(c.after)}</strong>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </details>
              )}
            </article>
          ))}
        </div>
      </State>
      <Pagination page={page} totalPages={items.data?.pagination?.totalPages} onPage={setPage} />
    </>
  );
}
