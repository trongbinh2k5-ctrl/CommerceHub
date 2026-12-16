import { paymentMethodLabel } from '../OrderApproval';
import { date, money } from '../api';
import { Badge } from '../components';
import { ProductPhoto } from './ProductImages';
import type { Row } from './types';

export function ResourceCells({ section, row: r }: { section: string; row: Row }) {
  return (
    <>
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
              {r.method === 'SEPAY' ? 'SePay' : r.method === 'VNPAY' ? 'VNPAY (cũ)' : 'COD'}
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
    </>
  );
}
