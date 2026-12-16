import { AdminOrderSummary } from '../AdminOrderSummary';
import { GhnShippingPanel } from '../GhnShipping';
import { OrderApproval } from '../OrderApproval';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownToLine, Plus, Search } from 'lucide-react';
import { api, listItems } from '../api';
import { useSession } from '../context';
import { PageHeading, State } from '../components';
import type { Category } from '../types';
import { ExcelTools } from '../ExcelTools';
import type { Action, Row } from './types';
import { resourceFields } from './resourceFields';
import { ActionForm } from './ActionForm';
import { ResourceCells } from './ResourceCells';
import { ResourceActions } from './ResourceActions';

const tableHeaders: Record<string, string[]> = {
  products: ['Thiết bị / SKU', 'Giá bán', 'Tồn kho', 'Trạng thái'],
  categories: ['Danh mục', 'Đường dẫn', 'Trạng thái'],
  orders: ['Đơn hàng / Khách hàng', 'Ngày tạo', 'Giá trị', 'Trạng thái'],
  shipping: ['Vận đơn', 'Đơn vị', 'Đơn hàng', 'Trạng thái'],
  payments: ['Đơn hàng', 'Số tiền', 'Trạng thái'],
  reviews: ['Nội dung', 'Số sao', 'Ngày tạo', 'Trạng thái'],
  coupons: ['Mã', 'Giá trị', 'Thời hạn', 'Trạng thái'],
};
export function Resource({ section, title }: { section: string; title: string }) {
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
  const categoryOptions =
    categories.data?.data.filter((c) => c.isActive).map((c) => ({ value: c._id, label: c.name })) ||
    [];
  const fields = resourceFields(categoryOptions);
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
                  <ResourceCells section={section} row={r} />
                  <td>
                    <ResourceActions
                      section={section}
                      row={r}
                      fields={fields}
                      setAction={setAction}
                    />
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
