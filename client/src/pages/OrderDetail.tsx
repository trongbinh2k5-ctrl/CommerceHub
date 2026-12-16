import { RefundRecipient } from '../RefundRecipient';
import { ReorderButton } from '../CustomerOrders';
import { RefundStatus } from '../RefundStatus';
import { CustomerOrderStatus } from '../CustomerOrderStatus';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Check, ChevronLeft, Clock, Truck, MapPin, X } from 'lucide-react';
import { api, ApiError, date, money } from '../api';
import { Badge, PaymentBadge, Dialog, FormError, PageHeading, State } from '../components';
import type { Order, Payment, Shipment } from '../types';
import { VnpayAction } from '../Vnpay';
import { SepayAction } from '../Sepay';
import { ReviewForm } from './ReviewForm';

function OrderTrackingStepper({ status }: { status: string }) {
  if (status === 'CANCELLED') {
    return (
      <div className="order-tracking-stepper cancelled" aria-label="Tiến trình đơn hàng">
        <div className="stepper-step completed">
          <div className="stepper-icon-wrap">
            <Check size={16} strokeWidth={2.5} />
          </div>
          <span className="stepper-step-title">Đã đặt đơn</span>
        </div>
        <div className="stepper-step active">
          <div
            className="stepper-icon-wrap"
            style={{ background: '#b4233a', borderColor: '#b4233a' }}
          >
            <X size={16} />
          </div>
          <span className="stepper-step-title" style={{ color: '#b4233a' }}>
            Đã hủy đơn
          </span>
        </div>
      </div>
    );
  }
  const steps = [
    { key: 'placed', label: '1. Đặt hàng', isCompleted: true, isActive: status === 'PENDING' },
    {
      key: 'confirmed',
      label: '2. Xác nhận',
      isCompleted: ['CONFIRMED', 'SHIPPING', 'DELIVERED'].includes(status),
      isActive: status === 'CONFIRMED',
    },
    {
      key: 'shipping',
      label: '3. Đang giao',
      isCompleted: ['SHIPPING', 'DELIVERED'].includes(status),
      isActive: status === 'SHIPPING',
    },
    {
      key: 'delivered',
      label: '4. Đã nhận hàng',
      isCompleted: status === 'DELIVERED',
      isActive: status === 'DELIVERED',
    },
  ];
  return (
    <div className="order-tracking-stepper" aria-label="Tiến trình đơn hàng">
      {steps.map((s) => (
        <div
          key={s.key}
          className={`stepper-step ${s.isCompleted ? 'completed' : ''} ${s.isActive ? 'active' : ''}`}
        >
          <div className="stepper-icon-wrap">
            {s.isCompleted ? <Check size={16} strokeWidth={2.5} /> : <Clock size={16} />}
          </div>
          <span className="stepper-step-title">{s.label}</span>
        </div>
      ))}
    </div>
  );
}
export function OrderDetail() {
  const { id } = useParams();
  const location = useLocation();
  const query = useQueryClient();
  const [cancel, setCancel] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const order = useQuery({ queryKey: ['order', id], queryFn: () => api<Order>(`/orders/${id}`) });
  const payment = useQuery({
    queryKey: ['payment', id],
    queryFn: () => api<Payment>(`/payments/orders/${id}`),
    refetchInterval: (q) =>
      q.state.data?.data.status === 'PENDING'
        ? 5000
        : ['REQUESTED', 'PROCESSING'].includes(q.state.data?.data.refundStatus || '')
          ? 10000
          : false,
  });
  const shipment = useQuery({
    queryKey: ['shipment', id],
    queryFn: () => api<Shipment>(`/shipping/me/orders/${id}`),
  });
  const o = order.data?.data;
  const cancelOrder = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api(`/orders/${id}/cancel`, 'PATCH');
      await Promise.all(
        [
          ['order-summary'],
          ['order', id],
          ['orders'],
          ['payment', id],
          ['shipment', id],
          ['products'],
          ['product'],
          ['home-products'],
        ].map((queryKey) => query.invalidateQueries({ queryKey })),
      );
      setCancel(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="shell order-detail">
      <Link className="text-link" to="/account?tab=orders">
        <ChevronLeft size={17} />
        Đơn hàng của tôi
      </Link>
      {(location.state as { placed?: boolean } | null)?.placed && (
        <div className="success-note" role="status">
          <Check />
          Đặt hàng thành công. Cảm ơn lựa chọn của bạn.
        </div>
      )}
      <FormError error={(location.state as { paymentError?: string } | null)?.paymentError || ''} />
      <State loading={order.isLoading} error={order.error} retry={() => order.refetch()}>
        {o && (
          <>
            <PageHeading
              kicker={`BC / ${date(o.createdAt)}`}
              title={`Đơn #${o._id.slice(-8).toUpperCase()}`}
            >
              <CustomerOrderStatus order={o} />
            </PageHeading>
            {!(
              o.status === 'PENDING' &&
              o.paymentMethod !== 'COD' &&
              payment.data?.data.status !== 'PAID'
            ) && <OrderTrackingStepper status={o.status} />}
            <div className="checkout-layout">
              <section>
                {o.status === 'DELIVERED' && (
                  <div className="order-delivered-banner">
                    <div className="delivered-banner-content">
                      <div className="banner-star-badge">★</div>
                      <div>
                        <h4>Đơn hàng đã được giao thành công!</h4>
                        <p>
                          Bạn thấy thiết bị thế nào? Hãy chia sẻ đánh giá để giúp những khách hàng
                          khác nhé.
                        </p>
                      </div>
                    </div>
                    <button className="button small" onClick={() => setReview(true)}>
                      Đánh giá sản phẩm <ArrowUpRight size={15} />
                    </button>
                  </div>
                )}
                <article className="order-card">
                  {o.items.map((i) => (
                    <p key={i.productId}>
                      <Link to={`/products/${i.productId}`}>
                        {i.name} × {i.quantity}
                      </Link>
                      <strong>{money(i.subtotal)}</strong>
                    </p>
                  ))}
                  <div className="order-card-bottom">
                    <span>
                      Giảm giá: {money(o.discountAmount || 0)} · Phí giao hàng:{' '}
                      {money(o.shippingFee || 0)}
                    </span>
                    <strong>Tổng: {money(o.totalAmount)}</strong>
                  </div>
                </article>
                <h2 className="icon-heading">
                  <Truck size={22} aria-hidden="true" />
                  Hành trình đơn hàng
                </h2>
                {shipment.isLoading ? (
                  <State loading />
                ) : shipment.error ? (
                  <div className="subtle-box">
                    {shipment.error instanceof ApiError && shipment.error.status === 404 ? (
                      'Chưa có vận đơn. Đơn hàng sẽ được cập nhật khi bàn giao cho đơn vị vận chuyển.'
                    ) : (
                      <>
                        <p>{shipment.error.message}</p>
                        <button className="text-link" onClick={() => shipment.refetch()}>
                          Thử lại
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  shipment.data && (
                    <article className="subtle-box">
                      <Badge status={shipment.data.data.status} />
                      <p>
                        {shipment.data.data.carrier} · {shipment.data.data.trackingCode}
                      </p>
                      {shipment.data.data.events?.map((h, i) => (
                        <p key={i}>
                          <small>{new Date(h.createdAt).toLocaleString('vi-VN')} · </small>
                          <Badge status={h.toStatus} />
                          {h.note && ` · ${h.note}`}
                        </p>
                      ))}
                    </article>
                  )
                )}
              </section>
              <aside className="summary">
                <h2 className="icon-heading">
                  <MapPin size={22} aria-hidden="true" />
                  Thông tin giao hàng
                </h2>
                <p>
                  <strong>{o.shippingAddress.fullName}</strong>
                  <br />
                  {o.shippingAddress.phone}
                  <br />
                  {o.shippingAddress.detail}
                  <br />
                  {o.shippingAddress.ward}, {o.shippingAddress.province}
                </p>
                <hr />
                <p>
                  {o.paymentMethod === 'SEPAY'
                    ? 'Thanh toán SePay'
                    : o.paymentMethod === 'VNPAY'
                      ? 'Thanh toán VNPAY (cũ)'
                      : 'Thanh toán khi nhận hàng (COD)'}
                </p>
                {o.paymentMethod === 'SEPAY' && o.status !== 'CANCELLED' && (
                  <SepayAction orderId={o._id} paid={payment.data?.data.status === 'PAID'} />
                )}
                {o.paymentMethod === 'VNPAY' && o.status !== 'CANCELLED' && (
                  <VnpayAction orderId={o._id} paid={payment.data?.data.status === 'PAID'} />
                )}
                {payment.data ? (
                  <PaymentBadge status={payment.data.data.status} />
                ) : payment.isLoading ? (
                  <p>Đang tải thanh toán…</p>
                ) : (
                  <p className="muted">Chưa tải được trạng thái thanh toán.</p>
                )}
                {['PENDING', 'CONFIRMED'].includes(o.status) &&
                  ['PENDING', 'PAID'].includes(payment.data?.data.status || '') &&
                  (!shipment.data ||
                    ['READY', 'CANCELLED'].includes(shipment.data.data.status)) && (
                    <button
                      className="button outline"
                      data-tone="danger"
                      onClick={() => setCancel(true)}
                    >
                      Hủy đơn hàng
                    </button>
                  )}
                {payment.data && (
                  <>
                    <RefundStatus payment={payment.data.data} detailed />
                    <RefundRecipient payment={payment.data.data} />
                  </>
                )}
                {['CANCELLED', 'DELIVERED', 'RETURNED'].includes(o.status) && (
                  <ReorderButton orderId={o._id} />
                )}
                {o.status === 'DELIVERED' && (
                  <Link className="button outline" to={'/account?tab=support&orderId=' + o._id}>
                    Yêu cầu đổi trả / bảo hành
                  </Link>
                )}
                {o.status === 'DELIVERED' && (
                  <button className="button" onClick={() => setReview(true)}>
                    Viết đánh giá <ArrowUpRight size={17} />
                  </button>
                )}
              </aside>
            </div>
          </>
        )}
      </State>
      {cancel && (
        <Dialog title="Hủy đơn hàng?" close={() => setCancel(false)}>
          <p>Hủy đơn trước khi bàn giao. Tiền đã thanh toán chưa tự hoàn.</p>
          <FormError error={error} />
          <button className="button danger" disabled={busy} onClick={cancelOrder}>
            {busy ? 'Đang hủy…' : 'Xác nhận hủy'}
          </button>
        </Dialog>
      )}
      {review && o && <ReviewForm order={o} close={() => setReview(false)} />}
    </div>
  );
}
