import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight } from 'lucide-react';
import { api, peekBuyNowIntent, popBuyNowIntent } from '../api';
import { useSession } from '../context';
import { FormError, State } from '../components';

export function Auth({ register = false }: { register?: boolean }) {
  const { user, loading, login, notify } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const finishing = useRef(false);
  const options = useQuery({
    queryKey: ['auth-options'],
    queryFn: () =>
      api<{ emailDeliveryAvailable: boolean; verificationRequired: boolean }>('/auth/options'),
  });
  const navState = location.state as { from?: string; buyNowName?: string } | null;
  const from = navState?.from || '/account';
  const buyNowName =
    from === '/checkout'
      ? navState?.buyNowName || peekBuyNowIntent()?.name || 'sản phẩm đã chọn'
      : undefined;
  if (loading) return <State loading />;
  if (user && !busy && !finishing.current)
    return (
      <Navigate to={from === '/checkout' && user.role !== 'CUSTOMER' ? '/admin' : from} replace />
    );
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    finishing.current = true;
    setBusy(true);
    setError('');
    try {
      const email = String(f.get('email')),
        password = String(f.get('password'));
      if (new TextEncoder().encode(password).length > 72)
        throw new Error('Mật khẩu quá dài. Vui lòng dùng mật khẩu ngắn hơn.');
      if (register) {
        if (password !== f.get('confirm')) throw new Error('Mật khẩu nhập lại chưa khớp.');
        const { data } = await api<{ verificationRequired: boolean; emailSent: boolean }>(
          '/auth/register',
          'POST',
          { fullName: f.get('fullName'), email, password },
        );
        if (data.verificationRequired) {
          finishing.current = false;
          navigate('/verify-email', { state: { email, emailSent: data.emailSent } });
          return;
        }
        if (data.emailSent) notify('Tài khoản đã được tạo. Kiểm tra email để xác minh.');
      }
      await login(email, password);
      const pending = from === '/checkout' ? popBuyNowIntent() : null;
      if (pending) {
        try {
          await api('/cart/items', 'POST', {
            productId: pending.productId,
            quantity: pending.quantity,
          });
          await client.invalidateQueries({ queryKey: ['cart'] });
          navigate('/checkout', { replace: true });
          return;
        } catch (buyErr) {
          notify((buyErr as Error).message);
          navigate(`/products/${pending.productId}`, { replace: true });
          return;
        }
      }
      navigate(from, { replace: true });
    } catch (e) {
      finishing.current = false;
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell auth-layout">
      <div className="auth-editorial">
        <span className="eyebrow">Tài khoản BerylCore</span>
        <h1>
          Tài khoản của bạn.
          <br />
          <span className="serif-word">Mọi thứ trong tầm tay.</span>
        </h1>
        <p>Theo dõi đơn hàng, quản lý hồ sơ và địa chỉ nhận hàng.</p>
      </div>
      <div className="auth-form">
        <h2>{register ? 'Tạo tài khoản.' : 'Đăng nhập.'}</h2>
        {buyNowName && (
          <p className="subtle-box">
            Đăng nhập bằng tài khoản khách hàng để hoàn tất <strong>Mua ngay</strong>: {buyNowName}.
          </p>
        )}
        {register && options.data?.data.emailDeliveryAvailable === false && (
          <p className="subtle-box">
            Dịch vụ email chưa được kết nối. Trạng thái xác minh sẽ hiển thị trong hồ sơ; hệ thống
            không gửi mã khi chưa cấu hình.
          </p>
        )}
        <form key={String(register)} onSubmit={submit}>
          {register && (
            <label>
              Họ và tên
              <input name="fullName" required maxLength={100} autoComplete="name" />
            </label>
          )}
          <label>
            Email
            <input name="email" type="email" required maxLength={254} autoComplete="email" />
          </label>
          <label>
            Mật khẩu
            <input
              name="password"
              type={show ? 'text' : 'password'}
              required
              minLength={register ? 8 : 1}
              maxLength={72}
              autoComplete={register ? 'new-password' : 'current-password'}
            />
          </label>
          {register && (
            <label>
              Nhập lại mật khẩu
              <input
                name="confirm"
                type={show ? 'text' : 'password'}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
              />
            </label>
          )}
          <button
            type="button"
            className="text-link"
            aria-pressed={show}
            onClick={() => setShow(!show)}
          >
            {show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          </button>
          <FormError error={error} />
          <button
            className="button"
            disabled={
              busy ||
              (register &&
                options.data?.data.verificationRequired === true &&
                !options.data.data.emailDeliveryAvailable)
            }
          >
            {busy ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}
            <ArrowUpRight size={20} />
          </button>
        </form>
        {!register && (
          <p>
            <Link className="text-link" to="/forgot-password">
              Quên mật khẩu?
            </Link>{' '}
            ·{' '}
            <Link className="text-link" to="/verify-email">
              Xác minh email
            </Link>
          </p>
        )}
        <p className="muted">
          {register ? 'Bạn đã có tài khoản?' : 'Lần đầu đến BerylCore?'}{' '}
          <Link to={register ? '/login' : '/register'} state={{ from, buyNowName }}>
            {register ? 'Đăng nhập' : 'Tạo tài khoản'}
          </Link>
        </p>
      </div>
    </div>
  );
}
