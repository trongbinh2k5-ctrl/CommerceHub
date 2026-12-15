import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Scale, Trash2, X } from 'lucide-react';
import { money } from './api';
import { useSession } from './context';
import { Dialog, ProductImage } from './components';
import type { Product } from './types';

let store: Product[] = [];
const listeners = new Set<() => void>();
const notifyListeners = () => listeners.forEach((fn) => fn());

export function toggleCompareProduct(product: Product, notify?: (msg: string) => void) {
  const exists = store.some((item) => item._id === product._id);
  if (exists) {
    store = store.filter((item) => item._id !== product._id);
    notifyListeners();
    return;
  }
  if (store.length >= 3) {
    notify?.('Chỉ so sánh tối đa 3 thiết bị cùng lúc.');
    return;
  }
  store = [...store, product];
  notifyListeners();
}

export function useCompare() {
  const { notify } = useSession();
  const [items, setItems] = useState<Product[]>(store);
  useEffect(() => {
    const sync = () => setItems([...store]);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, []);
  return {
    items,
    has: (id: string) => items.some((p) => p._id === id),
    toggle: (product: Product) => toggleCompareProduct(product, notify),
    remove: (id: string) => {
      store = store.filter((p) => p._id !== id);
      notifyListeners();
    },
    clear: () => {
      store = [];
      notifyListeners();
    },
  };
}

export function CompareDock() {
  const { items, remove, clear } = useCompare();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  if (!items.length || location.pathname.startsWith('/admin')) return null;

  const specLabels = [
    ...new Set(
      items.flatMap((p) =>
        (p.specifications || [])
          .map((s) => s.label)
          .filter((l) => !/nguồn thông tin|ngày tra cứu/i.test(l)),
      ),
    ),
  ];

  return (
    <>
      <div className="compare-dock" role="region" aria-label="Thanh so sánh thiết bị">
        <div className="shell compare-dock-inner">
          <div className="compare-dock-items">
            {items.map((p) => (
              <div key={p._id} className="compare-dock-chip">
                <span>{p.name}</span>
                <button
                  type="button"
                  aria-label={`Bỏ so sánh ${p.name}`}
                  onClick={() => remove(p._id)}
                >
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
          <div className="compare-dock-actions">
            <button
              type="button"
              className="button small"
              disabled={items.length < 2}
              onClick={() => setOpen(true)}
            >
              <Scale size={15} /> So sánh ({items.length}/3)
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Xóa danh sách so sánh"
              onClick={clear}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
      {open && (
        <Dialog title="So sánh thiết bị" className="compare-dialog" close={() => setOpen(false)}>
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th>Tiêu chí</th>
                  {items.map((p) => (
                    <th key={p._id}>
                      <Link
                        to={`/products/${p._id}`}
                        className="compare-head-product"
                        onClick={() => setOpen(false)}
                      >
                        <div className="compare-head-thumb">
                          <ProductImage product={p} />
                        </div>
                        <span>{p.name}</span>
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>Giá bán</th>
                  {items.map((p) => (
                    <td key={p._id}>
                      <strong>{p.price > 0 ? money(p.price) : 'Liên hệ báo giá'}</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <th>Tình trạng</th>
                  {items.map((p) => (
                    <td key={p._id}>{p.stock > 0 ? `Còn ${p.stock} sản phẩm` : 'Tạm hết hàng'}</td>
                  ))}
                </tr>
                <tr>
                  <th>Thương hiệu</th>
                  {items.map((p) => (
                    <td key={p._id}>{p.brand || '—'}</td>
                  ))}
                </tr>
                <tr>
                  <th>Model</th>
                  {items.map((p) => (
                    <td key={p._id}>{p.modelName || '—'}</td>
                  ))}
                </tr>
                <tr>
                  <th>Bảo hành</th>
                  {items.map((p) => (
                    <td key={p._id}>{p.warrantyText || 'Theo chính sách cửa hàng'}</td>
                  ))}
                </tr>
                {specLabels.map((label) => (
                  <tr key={label}>
                    <th>{label}</th>
                    {items.map((p) => {
                      const found = p.specifications?.find((s) => s.label === label);
                      return <td key={p._id}>{found?.value || '—'}</td>;
                    })}
                  </tr>
                ))}
                <tr>
                  <th>Thao tác</th>
                  {items.map((p) => (
                    <td key={p._id}>
                      <Link
                        to={`/products/${p._id}`}
                        className="button small outline"
                        onClick={() => setOpen(false)}
                      >
                        Xem chi tiết <ArrowUpRight size={14} />
                      </Link>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </Dialog>
      )}
    </>
  );
}
