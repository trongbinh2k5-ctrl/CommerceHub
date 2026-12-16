import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export function Story() {
  return (
    <div className="shell story">
      <span className="eyebrow">VỀ BERYLCORE / BC</span>
      <h1>
        Đồ công nghệ.
        <br />
        Câu chuyện <span className="serif-word">con người.</span>
      </h1>
      <div className="story-grid">
        <span className="story-symbol">✳</span>
        <div>
          <p className="lead">Một thiết bị tốt là thứ bạn muốn sử dụng mỗi ngày.</p>
          <p>
            BerylCore là nơi bạn tìm thiết bị cho công việc, giải trí và những thói quen riêng.
            Chúng mình muốn việc lựa chọn trở nên rõ ràng hơn: tên gọi dễ hiểu, giá dễ tìm, trạng
            thái đơn hàng luôn trong tầm tay.
          </p>
          <p>
            Không cần một góc làm việc giống ai. Chỉ cần những món đồ phù hợp với cách bạn làm việc
            và tận hưởng.
          </p>
          <Link to="/products" className="button">
            Khám phá theo cách của bạn <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </div>
  );
}
