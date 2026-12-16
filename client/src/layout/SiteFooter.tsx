import { Link } from 'react-router-dom';
import { Cpu, ShieldCheck, Truck } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';

export function SiteFooter() {
  return (
    <>
      <section className="service-strip shell" aria-label="Thông tin mua sắm">
        <div>
          <Truck aria-hidden="true" />
          <span>
            Theo dõi đơn hàng<small>Trạng thái ngay trong tài khoản</small>
          </span>
        </div>
        <div>
          <ShieldCheck aria-hidden="true" />
          <span>
            Giá và tồn kho rõ ràng<small>Thông tin trên từng sản phẩm</small>
          </span>
        </div>
        <div>
          <Cpu aria-hidden="true" />
          <span>
            Tìm thiết bị phù hợp<small>Lọc theo danh mục và mức giá</small>
          </span>
        </div>
      </section>
      <footer className="site-footer">
        <div className="shell footer-top">
          <div className="footer-brand">
            <BrandLogo />
            <p>Thiết bị cho công việc và những điều bạn thích.</p>
          </div>
          <div>
            <span className="eyebrow footer-label">Khám phá</span>
            <Link to="/products">Tất cả thiết bị</Link>
            <Link to="/story">Về BerylCore</Link>
            <Link to="/contact">Liên hệ</Link>
          </div>
          <div>
            <span className="eyebrow footer-label">Chính sách</span>
            <Link to="/policies/shipping">Giao hàng</Link>
            <Link to="/policies/returns">Đổi trả</Link>
            <Link to="/policies/warranty">Bảo hành</Link>
          </div>
          <div>
            <span className="eyebrow footer-label">Mua sắm & hỗ trợ</span>
            <Link to="/account?tab=orders">Đơn hàng & địa chỉ</Link>
            <Link to="/cart">Giỏ hàng</Link>
            <Link to="/messages">Tin nhắn</Link>
            <Link to="/help">Hướng dẫn & FAQ</Link>
          </div>
        </div>
        <div className="shell footer-bottom">
          <span>© {new Date().getFullYear()} BerylCore</span>
          <nav className="footer-legal" aria-label="Thông tin pháp lý">
            <Link to="/policies/privacy">Quyền riêng tư</Link>
            <Link to="/policies/terms">Điều khoản</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
