import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../api';
import { useSession } from '../context';
import { Dialog, FormError } from '../components';
import type { Order } from '../types';

export function ReviewForm({ order, close }: { order: Order; close: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { notify } = useSession();
  const client = useQueryClient();
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('/reviews', 'POST', {
        productId: f.get('productId'),
        rating: Number(f.get('rating')),
        title: f.get('title'),
        comment: f.get('comment'),
      });
      await Promise.all([
        client.invalidateQueries({ queryKey: ['my-reviews'] }),
        client.invalidateQueries({ queryKey: ['product-reviews'] }),
        client.invalidateQueries({ queryKey: ['review-summary'] }),
      ]);
      notify('Cảm ơn bạn đã chia sẻ trải nghiệm.');
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title="Chia sẻ trải nghiệm" close={close}>
      <form onSubmit={submit}>
        <label>
          Sản phẩm
          <select name="productId">
            {order.items.map((i) => (
              <option value={i.productId} key={i.productId}>
                {i.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Số sao
          <select name="rating" defaultValue="5">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} sao
              </option>
            ))}
          </select>
        </label>
        <label>
          Tiêu đề
          <input name="title" minLength={3} maxLength={120} required />
        </label>
        <label>
          Cảm nhận của bạn
          <textarea name="comment" minLength={10} maxLength={2000} rows={4} required />
        </label>
        <FormError error={error} />
        <button className="button" disabled={busy}>
          {busy ? 'Đang gửi…' : 'Gửi đánh giá'}
        </button>
      </form>
    </Dialog>
  );
}
