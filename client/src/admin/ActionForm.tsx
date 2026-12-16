import { useState, type FormEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { api, uploadImage } from '../api';
import { Dialog, FormError } from '../components';
import type { Action, Row } from './types';
import { ImagePreview } from './ProductImages';

export function ActionForm({
  action,
  close,
  done,
}: {
  action: Action;
  close: () => void;
  done: () => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imageDraft, setImageDraft] = useState(String(action.defaults?.imageUrl ?? ''));
  const [uploading, setUploading] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(
    action.fields?.find((f) => f.name === 'status')?.options?.[0]?.value || '',
  );
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy || uploading) return;
    setError('');
    setBusy(true);
    const form = new FormData(e.currentTarget);
    const body: Row = { ...action.body };
    try {
      for (const field of action.fields || []) {
        const raw = String(form.get(field.name) || '');
        const editing = action.method === 'PATCH' && !!action.defaults;
        if (
          field.name === 'categoryId' &&
          editing &&
          raw === String(action.defaults?.categoryId ?? '')
        )
          continue;
        if (field.type === 'specs') {
          body[field.name] = raw
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean)
            .map((line) => {
              const at = line.indexOf(':');
              if (at < 1 || !line.slice(at + 1).trim())
                throw new Error('Mỗi thông số cần dạng Tên: Giá trị.');
              return { label: line.slice(0, at).trim(), value: line.slice(at + 1).trim() };
            });
          continue;
        }
        if (field.type === 'images') {
          body[field.name] = raw
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean);
          continue;
        }
        if (field.optional && !raw) {
          if (
            editing &&
            [
              'categoryId',
              'imageUrl',
              'description',
              'brand',
              'modelName',
              'condition',
              'warrantyText',
              'origin',
              'bundle',
              'variantGroup',
              'variantLabel',
            ].includes(field.name)
          )
            body[field.name] = field.name === 'categoryId' ? null : '';
          continue;
        }
        body[field.name] =
          field.type === 'number'
            ? Number(raw)
            : field.type === 'datetime-local'
              ? new Date(raw).toISOString()
              : raw;
      }
      await api(action.path, action.method, Object.keys(body).length ? body : undefined);
      await done();
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={action.title} close={close}>
      <form onSubmit={submit}>
        {action.description && <p>{action.description}</p>}
        {action.fields?.map((f) => {
          const required =
            !f.optional ||
            (f.name === 'note' && ['DELIVERY_FAILED', 'RETURNING'].includes(selectedStatus));
          const currentOption = String(action.defaults?.[f.name] ?? '');
          if (f.name === 'imageUrl')
            return (
              <div className="admin-image-field" key={f.name}>
                <label>
                  {f.label}
                  {f.optional && ' (tùy chọn)'}
                  <input
                    name={f.name}
                    value={imageDraft}
                    onChange={(e) => setImageDraft(e.target.value)}
                    required={required}
                    maxLength={2048}
                    placeholder="https://… hoặc /images/…"
                  />
                </label>
                <label>
                  {uploading
                    ? 'Đang tải ảnh…'
                    : 'Hoặc tải ảnh từ máy (PNG, JPEG, WebP · tối đa 5 MB)'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={uploading || busy}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      setUploading(true);
                      setError('');
                      try {
                        setImageDraft(await uploadImage(file));
                      } catch (err) {
                        setError((err as Error).message);
                      } finally {
                        setUploading(false);
                      }
                    }}
                  />
                </label>
                <ImagePreview source={imageDraft} />
                {imageDraft && (
                  <button type="button" className="text-link" onClick={() => setImageDraft('')}>
                    Xóa đường dẫn ảnh
                  </button>
                )}
              </div>
            );
          if (f.type === 'specs' || f.type === 'images')
            return (
              <label key={f.name}>
                {f.label}
                <textarea
                  name={f.name}
                  rows={5}
                  maxLength={16000}
                  defaultValue={
                    f.type === 'images'
                      ? (action.defaults?.[f.name] || []).join('\n')
                      : (action.defaults?.[f.name] || [])
                          .map((s: Row) => s.label + ': ' + s.value)
                          .join('\n')
                  }
                  placeholder={
                    f.type === 'images'
                      ? 'Mỗi dòng một URL ảnh'
                      : 'CPU: Cấu hình chính xác\nRAM: Cấu hình chính xác'
                  }
                />
              </label>
            );
          return (
            <label key={f.name}>
              {f.label}
              {!required && ' (tùy chọn)'}
              {f.options ? (
                <select
                  name={f.name}
                  defaultValue={currentOption}
                  required={required}
                  onChange={(e) => {
                    if (f.name === 'status') setSelectedStatus(e.target.value);
                  }}
                >
                  {f.optional && <option value="">Không chọn</option>}
                  {currentOption && !f.options.some((o) => o.value === currentOption) && (
                    <option value={currentOption}>Danh mục hiện tại (đã ẩn)</option>
                  )}
                  {f.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea
                  name={f.name}
                  defaultValue={action.defaults?.[f.name]}
                  rows={4}
                  required={required}
                  minLength={f.minLength}
                  maxLength={f.maxLength ?? 4000}
                />
              ) : (
                <input
                  name={f.name}
                  defaultValue={action.defaults?.[f.name]}
                  type={f.type || 'text'}
                  required={required}
                  min={f.min ?? (f.type === 'number' ? 0 : undefined)}
                  max={f.max ?? (f.type === 'number' ? Number.MAX_SAFE_INTEGER : undefined)}
                  step={f.type === 'number' ? 1 : undefined}
                  minLength={f.minLength}
                  maxLength={f.maxLength ?? (f.name === 'imageUrl' ? 2048 : 255)}
                  pattern={f.pattern}
                />
              )}
            </label>
          );
        })}
        <FormError error={error} />
        <button
          className="button"
          data-tone={/^(Hủy|Xóa)/.test(action.title) ? 'danger' : undefined}
          disabled={busy || uploading}
        >
          {busy ? 'Đang lưu…' : 'Xác nhận'}
          <ArrowUpRight size={17} />
        </button>
      </form>
    </Dialog>
  );
}
