import { AdminWorkBadge } from './AdminWorkBadge';
import { AdminRefunds } from './AdminRefunds';
import { AdminOrderSummary } from './AdminOrderSummary';
import { GhnShippingPanel, GhnShipmentActions } from './GhnShipping';
import { OrderApproval, paymentMethodLabel } from './OrderApproval';
import { ChatWorkspace, useChatUnread } from './Chat';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDownToLine,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  Package,
  Plus,
  Search,
  Tags,
  Truck,
} from 'lucide-react';
import { api, date, listItems, money, uploadImage } from './api';
import { useSession } from './context';
import { Badge, Dialog, FormError, PageHeading, State } from './components';
import type { Category } from './types';
import { AdminOperations } from './AdminOperations';
import { AdminWorkflow } from './AdminWorkflow';
import { AdminAudit } from './AdminStaff';
import { ExcelTools } from './ExcelTools';
type Row = Record<string, any>;
type Field = {
  name: string;
  label: string;
  type?: string;
  options?: { value: string; label: string }[];
  optional?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
};
type Action = {
  title: string;
  path: string;
  method: string;
  fields?: Field[];
  defaults?: Row;
  body?: Row;
  description?: string;
};
const tabs = [
  ['chat', 'Hội thoại', MessageSquare],
  ['overview', 'Tổng quan', LayoutDashboard],
  ['products', 'Thiết bị', Boxes],
  ['categories', 'Danh mục', Tags],
  ['orders', 'Đơn hàng', Package],
  ['shipping', 'Vận chuyển', Truck],
  ['payments', 'Thanh toán', CreditCard],
  ['refunds', 'Hoàn tiền', CreditCard],
  ['reviews', 'Đánh giá', MessageSquare],
  ['coupons', 'Mã giảm giá', Tags],
  ['users', 'Tài khoản', MessageSquare],
  ['settings', 'Cửa hàng', Tags],
  ['support', 'Đổi trả / Bảo hành', MessageSquare],
  ['inventory', 'Lịch sử kho', Boxes],
  ['audit', 'Nhật ký quản trị', MessageSquare],
] as const;
const transitions: Record<string, string[]> = {
  READY: ['PICKED_UP'],
  PICKED_UP: ['IN_TRANSIT', 'RETURNING'],
  IN_TRANSIT: ['OUT_FOR_DELIVERY', 'RETURNING'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'DELIVERY_FAILED', 'RETURNING'],
  DELIVERY_FAILED: ['OUT_FOR_DELIVERY', 'RETURNING'],
  RETURNING: ['RETURNED'],
};
const labels: Record<string, string> = {
  PICKED_UP: 'Đã lấy hàng',
  IN_TRANSIT: 'Đang trung chuyển',
  OUT_FOR_DELIVERY: 'Đang giao',
  DELIVERY_FAILED: 'Giao thất bại',
  RETURNING: 'Đang hoàn',
  RETURNED: 'Đã hoàn',
  DELIVERED: 'Đã giao',
};
function canPreviewImage(value: string) {
  if (!value || value.length > 2048) return false;
  if (/^\/api\/media\/[a-f0-9-]{36}\.(png|jpg|webp)$/.test(value)) return true;
  if (/^\/images\/[a-zA-Z0-9_/-]+\.(png|jpe?g|webp|avif)$/i.test(value) && !value.includes('..'))
    return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
function ProductPhoto({ source, name }: { source?: string; name: string }) {
  const [failedSource, setFailedSource] = useState<string>();
  useEffect(() => {
    setFailedSource(undefined);
  }, [source]);
  return (
    <span className="admin-product-thumb">
      {source && canPreviewImage(source) && source !== failedSource ? (
        <img
          key={source}
          src={source}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(source)}
        />
      ) : (
        <Package size={24} strokeWidth={1.2} />
      )}
    </span>
  );
}
function ImagePreview({ source }: { source: string }) {
  const [failedSource, setFailedSource] = useState<string>();
  useEffect(() => {
    setFailedSource(undefined);
  }, [source]);
  const failed = source === failedSource;
  const valid = canPreviewImage(source);
  return (
    <div className="admin-image-preview">
      {valid && !failed ? (
        <img
          key={source}
          src={source}
          alt="Xem trước ảnh sản phẩm"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(source)}
        />
      ) : (
        <Package size={30} strokeWidth={1.2} />
      )}
      <div>
        <strong>
          {!source
            ? 'Chưa có ảnh sản phẩm'
            : !valid
              ? 'Đường dẫn ảnh chưa hợp lệ'
              : failed
                ? 'Không tải được ảnh từ đường dẫn này'
                : 'Xem trước ảnh sản phẩm'}
        </strong>
        <p>
          {!source
            ? 'Dán đường dẫn ảnh thật của thiết bị để khách xem đúng sản phẩm.'
            : !valid
              ? 'Dùng HTTPS hoặc ảnh có sẵn trong /images/.'
              : failed
                ? 'Kiểm tra lại đường dẫn và quyền truy cập ảnh trước khi lưu.'
                : 'Ảnh này sẽ được dùng trên thẻ sản phẩm và trang chi tiết sau khi lưu.'}
        </p>
      </div>
    </div>
  );
}
function ActionForm({
  action,
  close,
  done,
}: {
  action: Action;
  close: () => void;
  done: () => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageDraft, setImageDraft] = useState(String(action.defaults?.imageUrl ?? ''));
  const [uploading, setUploading] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(
    action.fields?.find((f) => f.name === 'status')?.options?.[0]?.value || '',
  );
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy || uploading) return;
    setError('');
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const body: Row = { ...action.body };
    try {
      for (const field of action.fields || []) {
        const raw = String(form.get(field.name) || '');
        const editing = action.method === 'PATCH' && !!action.defaults;
        if (
          field.name === 'categoryId' &&
          editing &&
          raw === String(action.defaults?.categoryId ?? '')
        )
          continue;
        if (field.type === 'specs') {
          body[field.name] = raw
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean)
            .map((line) => {
              const at = line.indexOf(':');
              if (at < 1 || !line.slice(at + 1).trim())
                throw new Error('Mỗi thông số cần dạng Tên: Giá trị.');
              return { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
            });
          continue;
        }
        if (field.type === 'images') {
          body[field.name] = raw
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean);
          continue;
        }
        if (field.optional && !raw) {
          if (
            editing &&
            [
              'categoryId',
              'imageUrl',
              'description',
              'brand',
              'modelName',
              'condition',
              'warrantyText',
              'origin',
              'bundle',
              'variantGroup',
              'variantLabel',
            ].includes(field.name)
          )
            body[field.name] = field.name === 'categoryId' ? null : '';
          continue;
        }
        body[field.name] =
          field.type === 'number'
            ? Number(raw)
            : field.type === 'datetime-local'
              ? new Date(raw).toISOString()
              : raw;
      }
      await api(action.path, action.method, Object.keys(body).length ? body : undefined);
      await done();
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={action.title} close={close}>
      <form onSubmit={submit}>
        {action.description && <p>{action.description}</p>}
        {action.fields?.map((f) => {
          const required =
            !f.optional ||
            (f.name === 'note' && ['DELIVERY_FAILED', 'RETURNING'].includes(selectedStatus));
          const currentOption = String(action.defaults?.[f.name] ?? '');
          if (f.name === 'imageUrl')
            return (
              <div className="admin-image-field" key={f.name}>
                <label>
                  {f.label}
                  {f.optional && ' (tùy chọn)'}
                  <input
                    name={f.name}
                    value={imageDraft}
                    onChange={(e) => setImageDraft(e.target.value)}
                    required={required}
                    maxLength={2048}
                    placeholder="https://… hoặc /images/…"
                  />
                </label>
                <label>
                  {uploading
                    ? 'Đang tải ảnh…'
                    : 'Hoặc tải ảnh từ máy (PNG, JPEG, WebP · tối đa 5 MB)'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading || busy}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setUploading(true);
                      setError('');
                      try {
                        setImageDraft(await uploadImage(file));
                      } catch (err) {
                        setError((err as Error).message);
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
                <ImagePreview source={imageDraft} />
                {imageDraft && (
                  <button type="button" className="text-link" onClick={() => setImageDraft('')}>
                    Xóa đường dẫn ảnh
                  </button>
                )}
              </div>
            );
          if (f.type === 'specs' || f.type === 'images')
            return (
              <label key={f.name}>
                {f.label}
                <textarea
                  name={f.name}
                  rows={5}
                  maxLength={16000}
                  defaultValue={
                    f.type === 'images'
                      ? (action.defaults?.[f.name] || []).join('\n')
                      : (action.defaults?.[f.name] || [])
                          .map((s: Row) => s.label + ': ' + s.value)
                          .join('\n')
                  }
                  placeholder={
                    f.type === 'images'
                      ? 'Mỗi dòng một URL ảnh'
                      : 'CPU: Cấu hình chính xác\nRAM: Cấu hình chính xác'
                  }
                />
              </label>
            );
          return (
            <label key={f.name}>
              {f.label}
              {!required && ' (tùy chọn)'}
              {f.options ? (
                <select
                  name={f.name}
                  defaultValue={currentOption}
                  required={required}
                  onChange={(e) => {
                    if (f.name === 'status') setSelectedStatus(e.target.value);
                  }}
                >
                  {f.optional && <option value="">Không chọn</option>}
                  {currentOption && !f.options.some((o) => o.value === currentOption) && (
                    <option value={currentOption}>Danh mục hiện tại (đã ẩn)</option>
                  )}
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea
                  name={f.name}
                  defaultValue={action.defaults?.[f.name]}
                  rows={4}
                  required={required}
                  minLength={f.minLength}
                  maxLength={f.maxLength ?? 4000}
                />
              ) : (
                <input
                  name={f.name}
                  defaultValue={action.defaults?.[f.name]}
                  type={f.type || 'text'}
                  required={required}
                  min={f.min ?? (f.type === 'number' ? 0 : undefined)}
                  max={f.max ?? (f.type === 'number' ? Number.MAX_SAFE_INTEGER : undefined)}
                  step={f.type === 'number' ? 1 : undefined}
                  minLength={f.minLength}
                  maxLength={f.maxLength ?? (f.name === 'imageUrl' ? 2048 : 255)}
                  pattern={f.pattern}
                />
              )}
            </label>
          );
        })}
        <FormError error={error} />
        <button
          className="button"
          data-tone={/^(Hủy|Xóa)/.test(action.title) ? 'danger' : undefined}
          disabled={busy || uploading}
        >
          {busy ? 'Đang lưu…' : 'Xác nhận'}
          <ArrowUpRight size={17} />
        </button>
      </form>
    </Dialog>
  );
}
export function Admin() {
  const { user, loading } = useSession();
  const location = useLocation();
  const chatUnread = useChatUnread(user?.role === 'ADMIN' || user?.role === 'STAFF');
  if (loading) return <State loading />;
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (user.role === 'CUSTOMER')
    return (
      <div className="shell state">
        <h1>Khu vực vận hành.</h1>
        <p>Tài khoản của bạn không có quyền quản trị.</p>
        <Link className="button" to="/account">
          Về tài khoản
        </Link>
      </div>
    );
  const section =
    location.pathname.split('/')[2] || (user.role === 'ADMIN' ? 'overview' : 'orders');
  if (
    ['overview', 'users', 'settings', 'audit', 'refunds'].includes(section) &&
    user.role !== 'ADMIN'
  )
    return <Navigate to="/admin/orders" replace />;
  if (!tabs.some((t) => t[0] === section)) return <Navigate to="/admin" replace />;
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <span className="eyebrow">BC / CONTROL ROOM</span>
        <h2>
          Không gian
          <br />
          vận hành.
        </h2>
        <nav>
          {tabs
            .filter(
              (t) =>
                user.role === 'ADMIN' ||
                !['overview', 'users', 'settings', 'audit', 'refunds'].includes(t[0]),
            )
            .map(([key, name, Icon]) => (
              <NavLink to={`/admin/${key}`} key={key} className={section === key ? 'active' : ''}>
                <Icon size={18} />
                {name}
                {key === 'chat' && !!chatUnread.data?.data.count && (
                  <span
                    className="admin-work-count"
                    aria-hidden="true"
                    title={`${chatUnread.data.data.count} tin nhắn chưa đọc`}
                  >
                    {chatUnread.data.data.count > 99 ? '99+' : chatUnread.data.data.count}
                  </span>
                )}
                {(key === 'orders' || key === 'refunds') && <AdminWorkBadge kind={key} />}
                <ArrowUpRight size={14} />
              </NavLink>
            ))}
        </nav>
        <div className="admin-person">
          <span className="avatar">{user.fullName.charAt(0)}</span>
          <span>
            {user.fullName}
            <small>{user.role}</small>
          </span>
        </div>
      </aside>
      <div className="admin-main">
        <div className="admin-breadcrumb">
          <span>BERYLCORE / QUẢN TRỊ</span>
          <Link to="/" className="text-link">
            Về cửa hàng <ArrowUpRight size={15} />
          </Link>
        </div>
        {section === 'refunds' ? (
          <AdminRefunds />
        ) : section === 'chat' ? (
          <ChatWorkspace />
        ) : section === 'audit' ? (
          <AdminAudit />
        ) : section === 'overview' ? (
          <Overview />
        ) : section === 'support' || section === 'inventory' ? (
          <AdminWorkflow key={section} section={section} />
        ) : ['users', 'settings'].includes(section) ? (
          <AdminOperations key={section} section={section} />
        ) : (
          <Resource key={section} section={section} />
        )}
      </div>
    </div>
  );
}
function Overview() {
  const [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const [range, setRange] = useState('');
  const overview = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => api<Row>('/admin/dashboard/overview'),
  });
  const revenue = useQuery({
    queryKey: ['admin-revenue', range],
    queryFn: () =>
      api<{ data: { period: string; revenue: number; paymentCount: number }[] }>(
        `/admin/dashboard/revenue${range}`,
      ),
  });
  const low = useQuery({
    queryKey: ['admin-low-stock'],
    queryFn: () => api<Row>('/admin/dashboard/low-stock'),
  });
  const top = useQuery({
    queryKey: ['admin-top-products'],
    queryFn: () => api<Row>('/admin/dashboard/top-products?limit=5'),
  });
  const o = overview.data?.data;
  const bars = revenue.data?.data.data || [];
  const max = Math.max(1, ...bars.map((b) => b.revenue));
  return (
    <>
      <PageHeading kicker="DỮ LIỆU THỰC / TỔNG QUAN" title="Một góc nhìn rõ ràng.">
        <span className="date-stamp">{new Date().toLocaleDateString('vi-VN')}</span>
      </PageHeading>
      <State loading={overview.isLoading} error={overview.error} retry={() => overview.refetch()}>
        {o && (
          <div className="metric-grid">
            {[
              ['Doanh thu sau hoàn tiền', money(o.totalRevenue)],
              ['Tổng đơn hàng', o.totalOrders],
              ['Khách hàng', o.totalCustomers],
              ['Thiết bị', o.totalProducts],
            ].map(([k, v], i) => (
              <article key={k}>
                <span className="eyebrow">
                  0{i + 1} / {k}
                </span>
                <strong>{v}</strong>
                <span className="metric-caption">Dữ liệu toàn thời gian</span>
              </article>
            ))}
          </div>
        )}
      </State>
      <section className="admin-panel">
        <div className="section-heading">
          <h2>Doanh thu theo ngày</h2>
          <BarChart3 size={20} />
        </div>
        <form
          className="range-form"
          onSubmit={(e) => {
            e.preventDefault();
            setRange(`?from=${from}&to=${to}`);
          }}
        >
          <label>
            Từ ngày
            <input
              aria-label="Từ ngày"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              required
            />
          </label>
          <label>
            Đến ngày
            <input
              aria-label="Đến ngày"
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              required
            />
          </label>
          <button className="button small">Áp dụng</button>
        </form>
        <ExcelTools kind="revenue" filters={{ from, to }} />
        <State
          loading={revenue.isLoading}
          error={revenue.error}
          retry={() => revenue.refetch()}
          empty={!bars.length}
        >
          <div
            className="revenue-chart"
            role="img"
            aria-label="Biểu đồ doanh thu theo ngày. Dữ liệu chi tiết nằm bên dưới."
          >
            {bars.map((b) => (
              <div key={b.period} title={`${b.period}: ${money(b.revenue)}`}>
                <div style={{ height: `${Math.max(2, (b.revenue / max) * 170)}px` }} />
                <small>{b.period.slice(5)}</small>
              </div>
            ))}
          </div>
          <details>
            <summary>Xem bảng dữ liệu doanh thu</summary>
            <div
              className="table-wrap"
              role="region"
              aria-label="Bảng dữ liệu, cuộn ngang để xem thêm"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th>Ngày</th>
                    <th>Doanh thu</th>
                    <th>Thanh toán</th>
                  </tr>
                </thead>
                <tbody>
                  {bars.map((b) => (
                    <tr key={b.period}>
                      <td>{b.period}</td>
                      <td>{money(b.revenue)}</td>
                      <td>{b.paymentCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </State>
        <p className="muted">Đã trừ tiền hoàn, tính theo ngày thu tiền (UTC).</p>
      </section>
      <div className="dashboard-bottom">
        <DashboardList title="Thiết bị cần nhập thêm" state={low} type="stock" />
        <DashboardList title="Được lựa chọn nhiều" state={top} type="top" />
      </div>
    </>
  );
}
function DashboardList({ title, state, type }: { title: string; state: any; type: string }) {
  const raw = state.data?.data;
  const items: Row[] = Array.isArray(raw) ? raw : raw?.items || raw?.data || raw?.products || [];
  return (
    <section className="admin-panel">
      <h2>{title}</h2>
      <State
        loading={state.isLoading}
        error={state.error}
        retry={() => state.refetch()}
        empty={!items.length}
      >
        {items.map((p, i) => (
          <div className="dashboard-list-row" key={p._id || p.productId || i}>
            <span className="eyebrow">{String(i + 1).padStart(2, '0')}</span>
            <strong>{p.name || p.productName}</strong>
            <span>
              {type === 'stock'
                ? `${p.stock} còn lại`
                : `${p.quantitySold ?? p.totalQuantity ?? 0} đã bán`}
            </span>
          </div>
        ))}
      </State>
    </section>
  );
}
function Resource({ section }: { section: string }) {
  const [search, setSearch] = useState(
    () => new URLSearchParams(window.location.search).get('search') || '',
  );
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<Action | null>(null);
  const query = useQueryClient();
  const { notify } = useSession();
  const [onlyMissingImages, setOnlyMissingImages] = useState(false);
  const [status, setStatus] = useState('');
  const globalSearch = ['orders', 'payments'].includes(section);
  const paged = ['products', 'reviews', 'shipping', 'orders', 'payments'].includes(section);
  const endpoint = `/admin/${section}${paged ? `?page=${page}&limit=50${globalSearch ? `&search=${encodeURIComponent(search)}${status ? `&status=${status}` : ''}` : ''}` : ''}`;
  const data = useQuery({
    queryKey: ['admin-resource', section, page, globalSearch ? search : '', status],
    queryFn: () => api<Row[] | { items: Row[]; pagination?: Row; total?: number }>(endpoint),
  });
  const categories = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => api<Category[]>('/admin/categories'),
    enabled: section === 'products',
  });
  const rows = listItems<Row>(data.data?.data);
  const missingImages = rows.filter((r) => !r.imageUrl).length;
  const shown = rows.filter(
    (r) =>
      (!onlyMissingImages || !r.imageUrl) &&
      (globalSearch ||
        [
          r.name,
          r.sku,
          r.code,
          r._id,
          r.trackingCode,
          r.title,
          r.status,
          r.shippingAddress?.fullName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase())),
  );
  const payload = data.data?.data;
  const pagination =
    data.data?.pagination || (!Array.isArray(payload) ? payload?.pagination : undefined);
  const total = pagination?.total ?? (!Array.isArray(payload) ? payload?.total : undefined);
  const totalPages =
    pagination?.totalPages ?? (total === undefined ? undefined : Math.ceil(total / 50));
  const title = tabs.find((t) => t[0] === section)?.[1] || section;
  const categoryOptions =
    categories.data?.data.filter((c) => c.isActive).map((c) => ({ value: c._id, label: c.name })) ||
    [];
  const fields: Record<string, Field[]> = {
    products: [
      { name: 'name', label: 'Tên thiết bị' },
      { name: 'sku', label: 'Mã SKU' },
      { name: 'price', label: 'Giá bán (VND)', type: 'number' },
      { name: 'categoryId', label: 'Danh mục', options: categoryOptions, optional: true },
      { name: 'imageUrl', label: 'URL ảnh (HTTPS hoặc /images/...)', optional: true },
      { name: 'description', label: 'Mô tả', type: 'textarea', optional: true },
      { name: 'brand', label: 'Thương hiệu', optional: true, maxLength: 160 },
      { name: 'modelName', label: 'Mã model đầy đủ', optional: true, maxLength: 160 },
      { name: 'condition', label: 'Tình trạng hàng', optional: true, maxLength: 160 },
      { name: 'origin', label: 'Xuất xứ', optional: true, maxLength: 160 },
      {
        name: 'warrantyText',
        label: 'Thông tin bảo hành',
        type: 'textarea',
        optional: true,
        maxLength: 2000,
      },
      {
        name: 'bundle',
        label: 'Phụ kiện đi kèm',
        type: 'textarea',
        optional: true,
        maxLength: 2000,
      },
      {
        name: 'specifications',
        label: 'Thông số kỹ thuật (mỗi dòng Tên: Giá trị)',
        type: 'specs',
        optional: true,
      },
      {
        name: 'gallery',
        label: 'Bộ ảnh bổ sung (mỗi dòng một URL)',
        type: 'images',
        optional: true,
      },
      { name: 'variantGroup', label: 'Mã nhóm các SKU cùng dòng', optional: true, maxLength: 160 },
      {
        name: 'variantLabel',
        label: 'Tên phiên bản (RAM/SSD/màu thực tế)',
        optional: true,
        maxLength: 160,
      },
    ],
    categories: [
      { name: 'name', label: 'Tên danh mục' },
      { name: 'description', label: 'Mô tả', optional: true },
    ],
    shipping: [
      {
        name: 'orderId',
        label: 'ID đơn hàng đã xác nhận',
        maxLength: 24,
        pattern: '[a-fA-F0-9]{24}',
      },
      { name: 'carrier', label: 'Đơn vị vận chuyển', minLength: 2, maxLength: 80 },
      {
        name: 'trackingCode',
        label: 'Mã vận đơn (6–40 ký tự in hoa)',
        minLength: 6,
        maxLength: 40,
        pattern: '[A-Z0-9][A-Z0-9_\\-]{5,39}',
      },
      { name: 'carrierFee', label: 'Chi phí vận chuyển nội bộ (VND)', type: 'number' },
    ],
    coupons: [
      { name: 'code', label: 'Mã giảm giá', maxLength: 64, pattern: '[A-Za-z0-9_\\-]{1,64}' },
      {
        name: 'type',
        label: 'Loại',
        options: [
          { value: 'FIXED', label: 'Số tiền cố định' },
          { value: 'PERCENT', label: 'Phần trăm' },
        ],
      },
      { name: 'value', label: 'Giá trị giảm', type: 'number', min: 1 },
      { name: 'minSubtotal', label: 'Đơn tối thiểu (VND)', type: 'number' },
      { name: 'maxUses', label: 'Tổng lượt sử dụng', type: 'number', min: 1 },
      { name: 'startsAt', label: 'Bắt đầu', type: 'datetime-local' },
      { name: 'expiresAt', label: 'Kết thúc', type: 'datetime-local' },
    ],
  };
  const done = async () => {
    await query.invalidateQueries();
    notify('Đã lưu thay đổi.');
  };
  const add = () =>
    setAction({
      title: `Thêm ${title.toLowerCase()}`,
      path: ['products'].includes(section) ? '/products' : `/admin/${section}`,
      method: 'POST',
      fields: fields[section],
    });
  const confirm = (title: string, path: string, body?: Row, method = 'PATCH') =>
    setAction({
      title,
      path,
      body,
      method,
      description: 'Kiểm tra thông tin trước khi xác nhận. Thay đổi sẽ được lưu vào hệ thống.',
    });
  const exportCSV = () => {
    const columns = [
      '_id',
      'name',
      'sku',
      'code',
      'status',
      'price',
      'stock',
      'amount',
      'totalAmount',
    ];
    const escape = (x: unknown) =>
      `"${String(x ?? '')
        .replace(/^[=+@\-\t\r]/, "'$&")
        .replace(/"/g, '""')}"`;
    const text =
      '\uFEFF' +
      [columns.join(','), ...shown.map((r) => columns.map((c) => escape(r[c])).join(','))].join(
        '\r\n',
      );
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `berylcore-${section}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const csvButton = (
    <button
      className="button outline small"
      aria-label="Xuất trang CSV"
      onClick={exportCSV}
      disabled={!shown.length}
    >
      <ArrowDownToLine size={16} />
      Xuất trang CSV
    </button>
  );
  const tableHeaders: Record<string, string[]> = {
    products: ['Thiết bị / SKU', 'Giá bán', 'Tồn kho', 'Trạng thái'],
    categories: ['Danh mục', 'Đường dẫn', 'Trạng thái'],
    orders: ['Đơn hàng / Khách hàng', 'Ngày tạo', 'Giá trị', 'Trạng thái'],
    shipping: ['Vận đơn', 'Đơn vị', 'Đơn hàng', 'Trạng thái'],
    payments: ['Đơn hàng', 'Số tiền', 'Trạng thái'],
    reviews: ['Nội dung', 'Số sao', 'Ngày tạo', 'Trạng thái'],
    coupons: ['Mã', 'Giá trị', 'Thời hạn', 'Trạng thái'],
  };
  return (
    <>
      <PageHeading kicker="BC / VẬN HÀNH" title={`${title}.`}>
        {fields[section] && (
          <button className="button small" onClick={add}>
            <Plus size={17} />
            Thêm mới
          </button>
        )}
      </PageHeading>
      {['products', 'categories', 'orders', 'payments', 'shipping', 'reviews', 'coupons'].includes(
        section,
      ) && (
        <ExcelTools
          kind={
            section as
              'products' | 'categories' | 'orders' | 'payments' | 'shipping' | 'reviews' | 'coupons'
          }
          ids={shown.map((r) => r._id)}
          filters={{ search, status, missingImages: onlyMissingImages }}
          allowImport={['products', 'categories'].includes(section)}
          extraActions={csvButton}
        />
      )}
      {section === 'shipping' && <GhnShippingPanel />}
      <div className="resource-toolbar">
        <label className="table-search">
          <Search size={17} />
          <input
            aria-label={globalSearch ? 'Tìm trên toàn hệ thống' : 'Tìm trong trang hiện tại'}
            placeholder={
              globalSearch
                ? section === 'orders'
                  ? 'Tên người nhận, điện thoại hoặc ID đầy đủ…'
                  : 'ID thanh toán hoặc đơn hàng đầy đủ…'
                : 'Tìm trong trang hiện tại…'
            }
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {globalSearch && (
          <label>
            Lọc trạng thái
            <select
              aria-label="Lọc trạng thái"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Tất cả trạng thái</option>
              {(section === 'orders'
                ? ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURNED']
                : ['PENDING', 'PAID', 'CANCELLED']
              ).map((v) => (
                <option key={v} value={v}>
                  {
                    (
                      {
                        PENDING: 'Chờ xử lý',
                        CONFIRMED: 'Đã xác nhận',
                        SHIPPING: 'Đang giao',
                        DELIVERED: 'Đã giao',
                        CANCELLED: 'Đã hủy',
                        RETURNED: 'Đã hoàn',
                        PAID: 'Đã thanh toán',
                      } as Row
                    )[v]
                  }
                </option>
              ))}
            </select>
          </label>
        )}
        {section === 'products' && (
          <button
            type="button"
            className="button outline small image-coverage"
            aria-pressed={onlyMissingImages}
            title="Lọc sản phẩm chưa có ảnh trong trang hiện tại"
            onClick={() => setOnlyMissingImages(!onlyMissingImages)}
          >
            Chưa có ảnh ({missingImages})
          </button>
        )}
      </div>
      {section === 'orders' && <AdminOrderSummary />}
      <p className="table-scroll-hint">Vuốt ngang để xem đầy đủ cột và thao tác.</p>
      <State
        loading={data.isLoading}
        error={data.error}
        retry={() => data.refetch()}
        empty={!shown.length}
      >
        <div
          className="table-wrap"
          role="region"
          aria-label="Bảng dữ liệu, cuộn ngang để xem thêm"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                {tableHeaders[section]?.map((h) => (
                  <th key={h}>{h}</th>
                ))}
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r._id}>
                  {section === 'products' ? (
                    <>
                      <td>
                        <div className="admin-product-cell">
                          <ProductPhoto source={r.imageUrl} name={r.name} />
                          <div>
                            <strong>{r.name}</strong>
                            <small>{r.sku}</small>
                            {!r.imageUrl && <span className="missing-image-note">Chưa có ảnh</span>}
                          </div>
                        </div>
                      </td>
                      <td>{money(r.price)}</td>
                      <td>{r.stock}</td>
                      <td>
                        <span className={`badge ${r.isActive ? 'delivered' : 'cancelled'}`}>
                          {r.isActive ? 'Đang bán' : 'Đã ẩn'}
                        </span>
                      </td>
                    </>
                  ) : section === 'categories' ? (
                    <>
                      <td>
                        <strong>{r.name}</strong>
                      </td>
                      <td>{r.slug}</td>
                      <td>{r.isActive ? 'Hiển thị' : 'Đã ẩn'}</td>
                    </>
                  ) : section === 'orders' ? (
                    <>
                      <td>
                        <strong>#{r._id.slice(-8)}</strong>
                        <small>{r.shippingAddress?.fullName}</small>
                        <code title={r._id}>{r._id}</code>
                      </td>
                      <td>{date(r.createdAt)}</td>
                      <td>
                        {money(r.totalAmount)}
                        <small>{paymentMethodLabel(r.paymentMethod)}</small>
                      </td>
                      <td>
                        <Badge status={r.status} />
                      </td>
                    </>
                  ) : section === 'shipping' ? (
                    <>
                      <td>
                        <strong>{r.trackingCode}</strong>
                        {r.providerStatus && <small>GHN: {r.providerStatus}</small>}
                      </td>
                      <td>{r.carrier}</td>
                      <td>
                        <code>{typeof r.orderId === 'object' ? r.orderId?._id : r.orderId}</code>
                      </td>
                      <td>
                        <Badge status={r.status} />
                      </td>
                    </>
                  ) : section === 'payments' ? (
                    <>
                      <td>
                        <code>{typeof r.orderId === 'object' ? r.orderId?._id : r.orderId}</code>
                      </td>
                      <td>
                        {money(r.amount)}
                        <small>
                          {r.method === 'SEPAY'
                            ? 'SePay'
                            : r.method === 'VNPAY'
                              ? 'VNPAY (cũ)'
                              : 'COD'}
                        </small>
                        {r.gatewayTransactionNo && <small>GD: {r.gatewayTransactionNo}</small>}
                      </td>
                      <td>
                        <Badge status={r.status} />
                        {r.refundStatus && (
                          <small>
                            {r.refundStatus === 'COMPLETED'
                              ? 'Đã hoàn tiền'
                              : r.refundStatus === 'PROCESSING'
                                ? 'Đang xử lý hoàn tiền'
                                : 'Chờ hoàn tiền'}
                          </small>
                        )}
                      </td>
                    </>
                  ) : section === 'reviews' ? (
                    <>
                      <td>
                        <strong>{r.title}</strong>
                        <p className="table-comment">{r.comment}</p>
                      </td>
                      <td>{r.rating} ★</td>
                      <td>{date(r.createdAt)}</td>
                      <td>
                        <Badge status={r.status} />
                      </td>
                    </>
                  ) : (
                    <>
                      <td>
                        <strong>{r.code}</strong>
                        <small>
                          {r.usedCount || 0}/{r.maxUses} lượt
                        </small>
                      </td>
                      <td>{r.type === 'PERCENT' ? `${r.value}%` : money(r.value)}</td>
                      <td>{date(r.expiresAt)}</td>
                      <td>{r.isActive ? 'Đang bật' : 'Đã tắt'}</td>
                    </>
                  )}
                  <td>
                    <div
                      className={`table-actions ${section === 'orders' ? 'order-table-actions' : ''}`}
                    >
                      {section === 'products' && (
                        <>
                          <button
                            onClick={() =>
                              setAction({
                                title: 'Sửa thiết bị',
                                path: `/products/${r._id}`,
                                method: 'PATCH',
                                fields: fields.products,
                                defaults: {
                                  ...r,
                                  categoryId:
                                    typeof r.categoryId === 'object'
                                      ? r.categoryId?._id
                                      : r.categoryId,
                                },
                              })
                            }
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() =>
                              setAction({
                                title: 'Điều chỉnh tồn kho',
                                path: `/admin/products/${r._id}/stock`,
                                method: 'PATCH',
                                fields: [
                                  {
                                    name: 'delta',
                                    label: 'Số lượng tăng (+) hoặc giảm (−)',
                                    type: 'number',
                                    min: -1000000,
                                  },
                                  { name: 'reason', label: 'Lý do điều chỉnh', maxLength: 500 },
                                ],
                                description: `Tồn hiện tại: ${r.stock}. Nhập phần thay đổi, không nhập tổng tồn mới.`,
                              })
                            }
                          >
                            Tồn kho
                          </button>
                          <button
                            onClick={() =>
                              confirm(
                                r.isActive ? 'Ẩn thiết bị' : 'Khôi phục thiết bị',
                                `/products/${r._id}${r.isActive ? '' : '/restore'}`,
                                undefined,
                                r.isActive ? 'DELETE' : 'PATCH',
                              )
                            }
                          >
                            {r.isActive ? 'Ẩn' : 'Khôi phục'}
                          </button>
                        </>
                      )}
                      {section === 'categories' && (
                        <>
                          <button
                            onClick={() =>
                              setAction({
                                title: 'Sửa danh mục',
                                path: `/admin/categories/${r._id}`,
                                method: 'PATCH',
                                fields: fields.categories,
                                defaults: r,
                              })
                            }
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() =>
                              confirm(
                                r.isActive ? 'Ẩn danh mục' : 'Khôi phục danh mục',
                                `/admin/categories/${r._id}${r.isActive ? '' : '/restore'}`,
                                undefined,
                                r.isActive ? 'DELETE' : 'PATCH',
                              )
                            }
                          >
                            {r.isActive ? 'Ẩn' : 'Khôi phục'}
                          </button>
                        </>
                      )}
                      {section === 'orders' && (
                        <>
                          <button
                            data-variant="primary"
                            onClick={() =>
                              setAction({
                                title: 'Duyệt đơn',
                                path: '',
                                method: '',
                                defaults: { view: r },
                              })
                            }
                          >
                            Duyệt đơn
                          </button>
                          {['PENDING', 'CONFIRMED'].includes(r.status) && (
                            <button
                              data-tone="danger"
                              onClick={() =>
                                confirm('Hủy đơn hàng', `/admin/orders/${r._id}/status`, {
                                  status: 'CANCELLED',
                                })
                              }
                            >
                              Hủy
                            </button>
                          )}
                          <button
                            onClick={() =>
                              setAction({
                                title: 'Chi tiết đơn hàng',
                                path: '',
                                method: '',
                                description: '',
                                body: undefined,
                                defaults: { view: r },
                              })
                            }
                          >
                            Chi tiết
                          </button>
                        </>
                      )}
                      {section === 'shipping' &&
                        r.provider !== 'GHN' &&
                        !!transitions[r.status]?.length && (
                          <button
                            data-variant="primary"
                            onClick={() =>
                              setAction({
                                title: 'Cập nhật vận chuyển',
                                path: `/admin/shipping/${r._id}/status`,
                                method: 'PATCH',
                                fields: [
                                  {
                                    name: 'status',
                                    label: 'Trạng thái tiếp theo',
                                    options: transitions[r.status].map((s) => ({
                                      value: s,
                                      label: labels[s],
                                    })),
                                  },
                                  {
                                    name: 'note',
                                    label: 'Ghi chú (bắt buộc khi giao thất bại hoặc hoàn hàng)',
                                    type: 'textarea',
                                    optional: true,
                                    maxLength: 500,
                                  },
                                ],
                              })
                            }
                          >
                            Cập nhật
                          </button>
                        )}
                      {section === 'shipping' && r.provider === 'GHN' && (
                        <GhnShipmentActions
                          orderId={typeof r.orderId === 'object' ? r.orderId._id : r.orderId}
                          canCancel={r.status === 'READY'}
                        />
                      )}
                      {section === 'payments' && (
                        <Link
                          className="text-link"
                          to={
                            '/admin/orders?search=' +
                            encodeURIComponent(
                              typeof r.orderId === 'object' ? r.orderId._id : r.orderId,
                            )
                          }
                        >
                          Xử lý tại đơn hàng
                        </Link>
                      )}
                      {section === 'reviews' && r.status !== 'DELETED' && (
                        <button
                          onClick={() =>
                            confirm(
                              r.status === 'VISIBLE' ? 'Ẩn đánh giá' : 'Hiện đánh giá',
                              `/admin/reviews/${r._id}/moderation`,
                              { status: r.status === 'VISIBLE' ? 'HIDDEN' : 'VISIBLE' },
                            )
                          }
                        >
                          {r.status === 'VISIBLE' ? 'Ẩn' : 'Hiện'}
                        </button>
                      )}
                      {section === 'coupons' && (
                        <button
                          onClick={() =>
                            confirm(
                              r.isActive ? 'Tắt mã giảm giá' : 'Bật mã giảm giá',
                              `/admin/coupons/${r._id}`,
                              { isActive: !r.isActive },
                            )
                          }
                        >
                          {r.isActive ? 'Tắt' : 'Bật'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </State>
      {paged && (
        <div className="pagination">
          <button
            className="button outline small"
            disabled={page === 1 || data.isFetching}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </button>
          <span>
            Trang {page} · {shown.length} kết quả
          </span>
          <button
            className="button outline small"
            disabled={
              data.isFetching || (totalPages === undefined ? rows.length < 50 : page >= totalPages)
            }
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
      {action &&
        (action.defaults?.view ? (
          <OrderApproval order={action.defaults.view} close={() => setAction(null)} />
        ) : (
          <ActionForm action={action} close={() => setAction(null)} done={done} />
        ))}
    </>
  );
}
