import { GhnShipmentActions } from '../GhnShipping';
import { Link } from 'react-router-dom';
import type { Row, Field, Action } from './types';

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

interface Props {
  section: string;
  row: Row;
  fields: Record<string, Field[]>;
  setAction: (action: Action) => void;
}
export function ResourceActions({ section, row: r, fields, setAction }: Props) {
  const confirm = (title: string, path: string, body?: Row, method = 'PATCH') =>
    setAction({
      title,
      path,
      body,
      method,
      description: 'Kiểm tra thông tin trước khi xác nhận. Thay đổi sẽ được lưu vào hệ thống.',
    });
  return (
    <div className={`table-actions ${section === 'orders' ? 'order-table-actions' : ''}`}>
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
                  categoryId: typeof r.categoryId === 'object' ? r.categoryId?._id : r.categoryId,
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
      {section === 'shipping' && r.provider !== 'GHN' && !!transitions[r.status]?.length && (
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
            encodeURIComponent(typeof r.orderId === 'object' ? r.orderId._id : r.orderId)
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
            confirm(r.isActive ? 'Tắt mã giảm giá' : 'Bật mã giảm giá', `/admin/coupons/${r._id}`, {
              isActive: !r.isActive,
            })
          }
        >
          {r.isActive ? 'Tắt' : 'Bật'}
        </button>
      )}
    </div>
  );
}
