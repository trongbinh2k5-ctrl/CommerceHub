import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { api, money } from './api';
import { PageHeading, ProductCard, State } from './components';
import type { Category, Product } from './types';
import { BrandLogoMark } from './BrandLogos';

export function Catalog({ collection, brand }: { collection?: Category; brand?: string } = {}) {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);
  const activeFilters = ['search', 'categoryId', 'maxPrice', 'brand', 'inStock'].filter(
    (key) => !!params.get(key),
  ).length;
  const searchParam = params.get('search') || '';
  useEffect(() => {
    setSearch(searchParam);
  }, [searchParam]);
  const page = Number(params.get('page') || 1);
  const query = new URLSearchParams(params);
  query.set('limit', '12');
  if (collection) query.set('categoryId', collection._id);
  if (brand) query.set('brand', brand);
  const products = useQuery({
    queryKey: ['products', query.toString()],
    queryFn: () => api<Product[]>(`/products?${query}`),
  });
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories'),
  });
  const facets = useQuery({
    queryKey: ['product-facets'],
    queryFn: () => api<{ brands: string[] }>('/products/facets'),
  });
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };
  const clearFilters = () => {
    setSearch('');
    setParams({});
  };
  return (
    <div className="shell catalog">
      {(collection || brand) && (
        <nav className="catalog-breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <span>/</span>
          <Link to={collection ? '/collections' : '/brands'}>
            {collection ? 'Danh mục' : 'Thương hiệu'}
          </Link>
          <span>/</span>
          <span aria-current="page">{collection?.name || brand}</span>
        </nav>
      )}
      <PageHeading
        kicker={
          collection
            ? 'BC / DANH MỤC THIẾT BỊ'
            : brand
              ? 'BC / THƯƠNG HIỆU'
              : 'BC / THIẾT BỊ & PHỤ KIỆN'
        }
        title={collection?.name || brand || 'Tất cả thiết bị'}
      />
      {(collection || brand) && (
        <p className="catalog-intro">
          {collection?.description ||
            (collection
              ? `Khám phá ${collection.name.toLowerCase()} và lọc theo mức giá, thương hiệu hoặc tình trạng hàng để chọn thiết bị phù hợp.`
              : `Khám phá thiết bị ${brand} đang có tại cửa hàng. Chọn danh mục và mức giá để thu hẹp lựa chọn.`)}
        </p>
      )}
      <div className="mobile-filter-bar">
        <button
          type="button"
          className="button outline filter-toggle"
          aria-label={activeFilters ? `Bộ lọc, ${activeFilters} điều kiện đang áp dụng` : 'Bộ lọc'}
          aria-expanded={filtersOpen}
          aria-controls="catalog-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          <SlidersHorizontal size={17} />
          Bộ lọc
          {activeFilters > 0 && (
            <span className="filter-count" aria-hidden="true">
              {activeFilters}
            </span>
          )}
        </button>
        {activeFilters > 0 && (
          <button type="button" className="filter-reset" onClick={clearFilters}>
            Xóa bộ lọc
          </button>
        )}
      </div>
      {(categories.isLoading || !!categories.error) && (
        <div className="catalog-filter-status">
          {categories.isLoading && (
            <p className="filter-feedback muted" role="status">
              Đang tải danh mục…
            </p>
          )}
          {categories.error && (
            <div className="filter-feedback" role="alert">
              <p>{categories.error.message}</p>
              <button type="button" className="text-link" onClick={() => categories.refetch()}>
                Tải lại danh mục
              </button>
            </div>
          )}
        </div>
      )}
      <div className="catalog-layout">
        <aside id="catalog-filters" className={`filters${filtersOpen ? ' is-open' : ''}`}>
          <h3>
            <SlidersHorizontal size={17} />
            Bộ lọc
          </h3>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              update('search', search);
            }}
          >
            <label>
              Tìm thiết bị
              <input
                placeholder="Tên sản phẩm…"
                maxLength={100}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
            <button className="button outline small">
              Tìm kiếm <ArrowRight size={15} />
            </button>
          </form>
          <span className="eyebrow">DANH MỤC</span>
          {collection ? (
            <>
              <p>{collection.name}</p>
              <Link className="text-link" to="/collections">
                Đổi danh mục <ArrowUpRight size={16} />
              </Link>
            </>
          ) : (
            <>
              <button
                className={!params.get('categoryId') ? 'filter-option active' : 'filter-option'}
                onClick={() => update('categoryId', '')}
              >
                Tất cả thiết bị <ArrowUpRight size={16} />
              </button>
              {categories.data?.data.map((c) => (
                <button
                  key={c._id}
                  className={
                    params.get('categoryId') === c._id ? 'filter-option active' : 'filter-option'
                  }
                  onClick={() => update('categoryId', c._id)}
                >
                  {c.name}
                  <ArrowUpRight size={16} />
                </button>
              ))}
            </>
          )}
          <label>
            Khoảng giá
            <select
              value={params.get('maxPrice') || ''}
              onChange={(e) => update('maxPrice', e.target.value)}
            >
              <option value="">Tất cả mức giá</option>
              <option value="500000">Đến 500.000 ₫</option>
              <option value="2000000">Đến 2.000.000 ₫</option>
              <option value="5000000">Đến 5.000.000 ₫</option>
              <option value="10000000">Đến 10.000.000 ₫</option>
              <option value="20000000">Đến 20.000.000 ₫</option>
              <option value="40000000">Đến 40.000.000 ₫</option>
            </select>
          </label>
          <div className="filter-quick-pills" aria-label="Chọn nhanh mức giá">
            {[
              ['2000000', '≤ 2tr'],
              ['5000000', '≤ 5tr'],
              ['10000000', '≤ 10tr'],
              ['20000000', '≤ 20tr'],
            ].map(([val, lbl]) => (
              <button
                key={lbl}
                type="button"
                className={params.get('maxPrice') === val ? 'active' : ''}
                onClick={() => update('maxPrice', params.get('maxPrice') === val ? '' : val)}
              >
                {lbl}
              </button>
            ))}
          </div>
          {brand ? (
            <p>
              Thương hiệu: <strong>{brand}</strong> · <Link to="/brands">Đổi thương hiệu</Link>
            </p>
          ) : (
            <>
              <label>
                Thương hiệu
                <select
                  value={params.get('brand') || ''}
                  onChange={(e) => update('brand', e.target.value)}
                >
                  <option value="">Tất cả thương hiệu</option>
                  {facets.data?.data.brands.map((brand) => (
                    <option key={brand} value={brand}>
                      {brand}
                    </option>
                  ))}
                </select>
              </label>
              {!!facets.data?.data.brands.length && (
                <>
                  <div className="filter-brand-grid" aria-label="Chọn nhanh hãng sản xuất">
                    {(showAllBrands
                      ? facets.data.data.brands
                      : facets.data.data.brands.slice(0, 6)
                    ).map((b) => (
                      <button
                        key={b}
                        type="button"
                        title={b}
                        aria-label={b}
                        aria-pressed={params.get('brand') === b}
                        className={params.get('brand') === b ? 'active' : ''}
                        onClick={() => update('brand', params.get('brand') === b ? '' : b)}
                      >
                        <BrandLogoMark brand={b} compact />
                      </button>
                    ))}
                  </div>
                  {facets.data.data.brands.length > 6 && (
                    <button
                      type="button"
                      className="text-link filter-brand-more"
                      onClick={() => setShowAllBrands((v) => !v)}
                    >
                      {showAllBrands
                        ? 'Thu gọn hãng'
                        : `Xem thêm (${facets.data.data.brands.length - 6})`}
                    </button>
                  )}
                </>
              )}
            </>
          )}
          <label>
            Tình trạng hàng
            <select
              value={params.get('inStock') || ''}
              onChange={(e) => update('inStock', e.target.value)}
            >
              <option value="">Tất cả</option>
              <option value="true">Còn hàng</option>
              <option value="false">Hết hàng</option>
            </select>
          </label>
          <button className="text-link" onClick={clearFilters}>
            Xóa bộ lọc ×
          </button>
        </aside>
        <div>
          <div className="catalog-toolbar">
            <span>
              {products.data?.pagination?.total ?? '—'} thiết bị
              {params.get('search') && ` cho “${params.get('search')}”`}
            </span>
            <label className="sort-label">
              Sắp xếp
              <select
                aria-label="Sắp xếp sản phẩm"
                value={params.get('sort') || ''}
                onChange={(e) => update('sort', e.target.value)}
              >
                <option value="">Mới nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </select>
            </label>
          </div>
          {activeFilters > 0 && (
            <div className="active-filter-chips" aria-label="Bộ lọc đang áp dụng">
              {params.get('search') && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => {
                    setSearch('');
                    update('search', '');
                  }}
                >
                  Từ khóa: {params.get('search')} ×
                </button>
              )}
              {params.get('categoryId') && !collection && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => update('categoryId', '')}
                >
                  Danh mục:{' '}
                  {categories.data?.data.find((c) => c._id === params.get('categoryId'))?.name ||
                    'Đã chọn'}{' '}
                  ×
                </button>
              )}
              {params.get('maxPrice') && (
                <button
                  type="button"
                  className="filter-chip"
                  onClick={() => update('maxPrice', '')}
                >
                  Giá đến {money(Number(params.get('maxPrice')))} ×
                </button>
              )}
              {params.get('brand') && !brand && (
                <button type="button" className="filter-chip" onClick={() => update('brand', '')}>
                  Hãng: {params.get('brand')} ×
                </button>
              )}
              {params.get('inStock') && (
                <button type="button" className="filter-chip" onClick={() => update('inStock', '')}>
                  {params.get('inStock') === 'true' ? 'Chỉ còn hàng' : 'Hết hàng'} ×
                </button>
              )}
            </div>
          )}
          <State
            loading={products.isLoading}
            error={products.error}
            retry={() => products.refetch()}
            empty={!products.data?.data.length}
          >
            <div className="product-grid catalog-grid">
              {products.data?.data.map((p, i) => (
                <ProductCard key={p._id} product={p} index={(page - 1) * 12 + i} />
              ))}
            </div>
          </State>
          {!!products.data?.pagination?.totalPages && products.data.pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                className="icon-button"
                disabled={page <= 1}
                onClick={() => update('page', String(page - 1))}
                aria-label="Trang trước"
              >
                <ChevronLeft />
              </button>
              <span>
                Trang {page} / {products.data.pagination.totalPages}
              </span>
              <button
                className="icon-button"
                disabled={page >= products.data.pagination.totalPages}
                onClick={() => update('page', String(page + 1))}
                aria-label="Trang sau"
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
