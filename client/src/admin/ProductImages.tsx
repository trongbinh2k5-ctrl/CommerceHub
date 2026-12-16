import { useEffect, useState } from 'react';
import { Package } from 'lucide-react';

function canPreviewImage(value: string) {
  if (!value || value.length > 2048) return false;
  if (/^\/api\/media\/[a-f0-9-]{36}\.(png|jpg|webp)$/.test(value)) return true;
  if (/^\/images\/[a-zA-Z0-9_/-]+\.(png|jpe?g|webp|avif)$/i.test(value) && !value.includes('..'))
    return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}
export function ProductPhoto({ source, name }: { source?: string; name: string }) {
  const [failedSource, setFailedSource] = useState<string>();
  useEffect(() => {
    setFailedSource(undefined);
  }, [source]);
  return (
    <span className="admin-product-thumb">
      {source && canPreviewImage(source) && source !== failedSource ? (
        <img
          key={source}
          src={source}
          alt={name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(source)}
        />
      ) : (
        <Package size={24} strokeWidth={1.2} />
      )}
    </span>
  );
}
export function ImagePreview({ source }: { source: string }) {
  const [failedSource, setFailedSource] = useState<string>();
  useEffect(() => {
    setFailedSource(undefined);
  }, [source]);
  const failed = source === failedSource;
  const valid = canPreviewImage(source);
  return (
    <div className="admin-image-preview">
      {valid && !failed ? (
        <img
          key={source}
          src={source}
          alt="Xem trước ảnh sản phẩm"
          referrerPolicy="no-referrer"
          onError={() => setFailedSource(source)}
        />
      ) : (
        <Package size={30} strokeWidth={1.2} />
      )}
      <div>
        <strong>
          {!source
            ? 'Chưa có ảnh sản phẩm'
            : !valid
              ? 'Đường dẫn ảnh chưa hợp lệ'
              : failed
                ? 'Không tải được ảnh từ đường dẫn này'
                : 'Xem trước ảnh sản phẩm'}
        </strong>
        <p>
          {!source
            ? 'Dán đường dẫn ảnh thật của thiết bị để khách xem đúng sản phẩm.'
            : !valid
              ? 'Dùng HTTPS hoặc ảnh có sẵn trong /images/.'
              : failed
                ? 'Kiểm tra lại đường dẫn và quyền truy cập ảnh trước khi lưu.'
                : 'Ảnh này sẽ được dùng trên thẻ sản phẩm và trang chi tiết sau khi lưu.'}
        </p>
      </div>
    </div>
  );
}
