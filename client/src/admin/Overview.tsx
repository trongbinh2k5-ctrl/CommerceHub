import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import { api, money } from '../api';
import { PageHeading, State } from '../components';
import { ExcelTools } from '../ExcelTools';
import type { Row } from './types';

export function Overview() {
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
