import { Dialog } from '../components';
import { HeaderNotifications } from '../HeaderNotifications';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
  UserRound,
  Menu,
  Cpu,
  ShieldCheck,
  Truck,
  LayoutDashboard,
  Package,
  Bell,
  Star,
  MessageCircle,
  LogOut,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useSession } from '../context';
import type { Cart } from '../types';
import { DiscoveryNav } from '../Discovery';
import { BrandLogo } from '../BrandLogo';
import { HeaderSearch } from './HeaderSearch';

export function SiteHeader() {
  const { user, logout } = useSession();
  const [menu, setMenu] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const sentinelRef = useRef<HTMLSpanElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const cart = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => api<Cart>('/cart'),
    enabled: user?.role === 'CUSTOMER',
  });
  const cartQuantity = cart.data?.data.totalQuantity || 0;
  const prevCartQty = useRef(cartQuantity);
  const [cartPopping, setCartPopping] = useState(false);
  useEffect(() => {
    if (cartQuantity > prevCartQty.current) {
      setCartPopping(true);
      const t = window.setTimeout(() => setCartPopping(false), 500);
      prevCartQty.current = cartQuantity;
      return () => window.clearTimeout(t);
    }
    prevCartQty.current = cartQuantity;
  }, [cartQuantity]);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(
      (entries) => setScrolled(!(entries[0]?.isIntersecting ?? true)),
      { threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    setMenu(false);
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (!menu) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenu(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [menu]);
  const currentTab = new URLSearchParams(location.search).get('tab') || 'profile';
  return (
    <>
      <a href="#main" className="skip-link">
        Đến nội dung chính
      </a>
      {menu && (
        <Dialog title="Menu" className="customer-menu-drawer" close={() => setMenu(false)}>
          <nav id="customer-menu" aria-label="Menu tài khoản">
            <span className="drawer-section-label">Khám phá</span>
            {[
              ['/', 'Trang chủ', Cpu],
              ['/products', 'Khám phá thiết bị', Package],
              ['/collections', 'Danh mục sản phẩm', LayoutDashboard],
              ['/story', 'Về BerylCore', ShieldCheck],
              ['/help', 'Hướng dẫn & FAQ', Star],
            ].map(([href, label, Icon]) => {
              const ItemIcon = Icon as typeof Package;
              return (
                <Link key={String(href)} to={String(href)} onClick={() => setMenu(false)}>
                  <ItemIcon size={20} aria-hidden="true" />
                  {String(label)}
                </Link>
              );
            })}
            {user && user.role !== 'CUSTOMER' ? (
              <>
                <span className="drawer-section-label">Vận hành & Tài khoản</span>
                {[
                  ['/admin', 'Trang quản trị', LayoutDashboard],
                  ['/admin/chat', 'Tin nhắn khách hàng', MessageCircle],
                  ['/account?tab=profile', 'Hồ sơ & bảo mật', UserRound],
                ].map(([href, label, Icon]) => {
                  const ItemIcon = Icon as typeof Package;
                  return (
                    <Link key={String(href)} to={String(href)} onClick={() => setMenu(false)}>
                      <ItemIcon size={20} aria-hidden="true" />
                      {String(label)}
                    </Link>
                  );
                })}
              </>
            ) : (
              <>
                <span className="drawer-section-label">Mua sắm & Tài khoản</span>
                {[
                  ['/account?tab=orders', 'Đơn hàng của tôi', Truck],
                  ['/cart', 'Giỏ hàng', ShoppingCart],
                  ['/account?tab=profile', 'Hồ sơ & bảo mật', UserRound],
                  ['/account?tab=notifications', 'Thông báo', Bell],
                  ['/messages', 'Tin nhắn & tư vấn', MessageCircle],
                ].map(([href, label, Icon]) => {
                  const ItemIcon = Icon as typeof Package;
                  return (
                    <Link key={String(href)} to={String(href)} onClick={() => setMenu(false)}>
                      <ItemIcon size={20} aria-hidden="true" />
                      {String(label)}
                    </Link>
                  );
                })}
              </>
            )}
            {user ? (
              <button
                className="drawer-logout-btn"
                onClick={() => {
                  setMenu(false);
                  logout();
                }}
              >
                <LogOut size={20} aria-hidden="true" />
                Đăng xuất
              </button>
            ) : (
              <Link to="/login" onClick={() => setMenu(false)}>
                <UserRound size={20} aria-hidden="true" />
                Đăng nhập / Đăng ký
              </Link>
            )}
          </nav>
        </Dialog>
      )}
      <span ref={sentinelRef} className="scroll-sentinel" aria-hidden="true" />
      <span className="header-scroll-progress" aria-hidden="true" />
      <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
        <div className="header-main shell">
          <button
            ref={menuButton}
            type="button"
            className="icon-button left-menu"
            aria-label="Mở menu"
            aria-expanded={menu}
            aria-controls={menu ? 'customer-menu' : undefined}
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <BrandLogo />
          <div className="navigation">
            <nav
              id="primary-navigation"
              className="header-navigation"
              aria-label="Điều hướng chính"
            >
              <div className="header-links">
                <NavLink to="/" end>
                  Trang chủ
                </NavLink>
                <NavLink to="/products">Tất cả thiết bị</NavLink>
                <NavLink to="/story">Về BerylCore</NavLink>
                {user &&
                  (user.role === 'CUSTOMER' ? (
                    <Link
                      to="/account?tab=orders"
                      className={
                        location.pathname === '/account' && currentTab === 'orders' ? 'active' : ''
                      }
                    >
                      Đơn hàng của tôi
                    </Link>
                  ) : (
                    <NavLink to="/account">Tài khoản</NavLink>
                  ))}
              </div>
              {user && (
                <button className="mobile-logout" onClick={logout}>
                  Đăng xuất
                </button>
              )}
            </nav>
          </div>
          <HeaderSearch />
          <div className="header-actions">
            <Link
              to={user ? '/account' : '/login'}
              className="account-link"
              aria-label={user ? `Tài khoản ${user.fullName}` : 'Đăng nhập tài khoản'}
            >
              <UserRound size={20} />
              <span>{user ? user.fullName.split(' ').at(-1) : 'Tài khoản'}</span>
            </Link>
            <HeaderNotifications />
            {user?.role === 'CUSTOMER' || !user ? (
              <Link
                to="/cart"
                className="bag-link cart-link"
                aria-label={`Giỏ hàng, ${cartQuantity} sản phẩm`}
              >
                <ShoppingCart size={24} strokeWidth={2} aria-hidden="true" />
                <span className="cart-label">Giỏ hàng</span>
                <span
                  className={`cart-count${cartPopping ? ' is-popping' : ''}`}
                  aria-hidden="true"
                >
                  {cartQuantity > 99 ? '99+' : cartQuantity}
                </span>
              </Link>
            ) : (
              <Link to="/admin" className="text-link" aria-label="Quản trị">
                <span>Quản trị</span>
                <LayoutDashboard size={20} />
              </Link>
            )}
          </div>
        </div>
        <DiscoveryNav />
      </header>
    </>
  );
}
