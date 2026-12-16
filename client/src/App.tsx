import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSession } from './context';
import { Catalog } from './Store';
import { SepayReturn } from './Sepay';
import { VnpayReturn } from './Vnpay';
import { Account } from './Account';
import { RecoveryPage } from './AccountExtras';
import { StorePage } from './StorePages';
import { ShoppingHelp } from './ShoppingHelp';
import { BrandPage, BrandsPage, CollectionPage, CollectionsPage } from './Discovery';
import { MessagesPage } from './Chat';
import { StaffOnboarding } from './StaffOnboarding';
import { lazy, Suspense } from 'react';
import { State } from './components';
import { Layout } from './layout/Layout';
import { Home } from './Home';
import { Auth } from './pages/Auth';
import { CartPage } from './pages/CartPage';
import { Checkout } from './pages/Checkout';
import { OrderDetail } from './pages/OrderDetail';
import { ProductDetail } from './pages/ProductDetail';
import { Story } from './pages/Story';

const Admin = lazy(() => import('./Admin').then(({ Admin }) => ({ default: Admin })));

export function CustomerGate() {
  const { user, loading } = useSession();
  const location = useLocation();
  if (loading)
    return (
      <div className="state" role="status">
        Đang khôi phục phiên…
      </div>
    );
  return !user ? (
    <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  ) : user.role !== 'CUSTOMER' ? (
    <div className="shell state">
      <p>Chức năng này dành cho tài khoản khách hàng.</p>
      <Link className="button" to="/admin">
        Đến quản trị
      </Link>
    </div>
  ) : (
    <Outlet />
  );
}
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<Catalog />} />
        <Route path="products/:id" element={<ProductDetail />} />
        <Route path="collections" element={<CollectionsPage />} />
        <Route path="collections/:slug" element={<CollectionPage />} />
        <Route path="brands" element={<BrandsPage />} />
        <Route path="brands/:brand" element={<BrandPage />} />
        <Route path="contact" element={<StorePage contact />} />
        <Route path="help" element={<ShoppingHelp />} />
        <Route path="policies/:slug" element={<StorePage />} />
        <Route path="story" element={<Story />} />
        <Route path="forgot-password" element={<RecoveryPage mode="forgot" />} />
        <Route path="reset-password" element={<RecoveryPage mode="reset" />} />
        <Route path="verify-email" element={<RecoveryPage mode="verify" />} />
        <Route path="login" element={<Auth />} />
        <Route path="change-password-required" element={<StaffOnboarding />} />
        <Route path="register" element={<Auth register />} />
        <Route path="account" element={<Account />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="payments/sepay/return" element={<SepayReturn />} />
        <Route element={<CustomerGate />}>
          <Route path="cart" element={<CartPage />} />
          <Route path="checkout" element={<Checkout />} />
          <Route path="payments/vnpay/return" element={<VnpayReturn />} />
          <Route path="orders/:id" element={<OrderDetail />} />
        </Route>
        <Route
          path="admin/*"
          element={
            <Suspense fallback={<State loading />}>
              <Admin />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <div className="shell state">
              <span className="eyebrow">404 / TRANG KHÔNG TỒN TẠI</span>
              <h1>Có lẽ bạn đã rẽ nhầm.</h1>
              <Link to="/" className="button">
                Về trang chủ <ArrowRight size={17} />
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
