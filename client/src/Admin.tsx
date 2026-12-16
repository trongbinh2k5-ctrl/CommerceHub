import { AdminWorkBadge } from './AdminWorkBadge';
import { AdminRefunds } from './AdminRefunds';
import { ChatWorkspace, useChatUnread } from './Chat';
import { Link, Navigate, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowUpRight,
  Boxes,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  Package,
  Tags,
  Truck,
} from 'lucide-react';
import { useSession } from './context';
import { State } from './components';
import { AdminOperations } from './AdminOperations';
import { AdminWorkflow } from './AdminWorkflow';
import { AdminAudit } from './AdminStaff';
import { Overview } from './admin/Overview';
import { Resource } from './admin/Resource';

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
const adminOnly = new Set(['overview', 'users', 'settings', 'audit', 'refunds']);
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
  if (adminOnly.has(section) && user.role !== 'ADMIN')
    return <Navigate to="/admin/orders" replace />;
  const tab = tabs.find(([key]) => key === section);
  if (!tab) return <Navigate to="/admin" replace />;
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
            .filter((t) => user.role === 'ADMIN' || !adminOnly.has(t[0]))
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
          <Resource title={tab[1]} key={section} section={section} />
        )}
      </div>
    </div>
  );
}
