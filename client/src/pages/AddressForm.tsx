import { DeliveryAddressFields } from '../DeliveryAddressFields';
import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { api } from '../api';
import { Dialog, FormError } from '../components';
import type { Address } from '../types';

export function AddressForm({
  address,
  close,
  onSaved,
}: {
  address?: Address;
  close: () => void;
  onSaved?: (address: Address) => void;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const query = useQueryClient();
  const fields: [keyof Address, string][] = [
    ['fullName', 'Người nhận'],
    ['phone', 'Số điện thoại'],
    ['province', 'Tỉnh / Thành phố'],
    ['ward', 'Phường / Xã'],
    ['detail', 'Số nhà, đường, địa chỉ chi tiết'],
    ['label', 'Ghi chú địa chỉ (tùy chọn)'],
  ];
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const data = Object.fromEntries(fields.map(([key]) => [key, form.get(key)]));
    setBusy(true);
    try {
      const saved = await api<Address>(
        address ? `/addresses/${address._id}` : '/addresses',
        address ? 'PATCH' : 'POST',
        data,
      );
      onSaved?.(saved.data);
      await query.invalidateQueries({ queryKey: ['addresses'] });
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={address ? 'Sửa địa chỉ' : 'Thêm địa chỉ'} close={close}>
      <form onSubmit={submit}>
        {fields.map(([key, label]) =>
          key === 'province' ? (
            <DeliveryAddressFields key={key} address={address} />
          ) : key === 'ward' ? null : (
            <label key={key}>
              {label}
              <input
                minLength={key === 'detail' ? 8 : undefined}
                name={key}
                defaultValue={String(address?.[key] || '')}
                required={key !== 'label'}
                maxLength={
                  key === 'phone' ? 10 : key === 'detail' ? 255 : key === 'label' ? 50 : 100
                }
                type={key === 'phone' ? 'tel' : 'text'}
                pattern={key === 'phone' ? '0[0-9]{9}' : undefined}
                placeholder={key === 'phone' ? '0901234567' : ''}
              />
            </label>
          ),
        )}
        <FormError error={error} />
        <button className="button" disabled={busy}>
          {busy ? 'Đang lưu…' : 'Lưu địa chỉ'}
          <Check size={17} />
        </button>
      </form>
    </Dialog>
  );
}
