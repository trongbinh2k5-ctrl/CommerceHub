import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, Package } from 'lucide-react';
import { api, money } from '../api';
import type { Product } from '../types';

export function HeaderSearch() {
  const [search, setSearch] = useState('');
  const [searchSuggestions, setSearchSuggestions] = useState<Product[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLFormElement>(null);
  const inputFocused = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    setSearchOpen(false);
  }, [location.pathname, location.search]);
  useEffect(() => {
    if (location.pathname === '/products')
      setSearch(new URLSearchParams(location.search).get('search') || '');
  }, [location.pathname, location.search]);
  useEffect(() => {
    const q = search.trim();
    let active = true;
    setSearchSuggestions([]);
    setSearchLoading(q.length >= 2);
    if (q.length < 2) {
      setSearchOpen(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await api<Product[]>(`/products?search=${encodeURIComponent(q)}&limit=5`);
        if (!active) return;
        setSearchSuggestions(res.data || []);
        if (inputFocused.current) setSearchOpen(true);
      } catch {
        if (active) setSearchSuggestions([]);
      } finally {
        if (active) setSearchLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search]);
  useEffect(() => {
    const dismissSearch = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node))
        setSearchOpen(false);
    };
    document.addEventListener('mousedown', dismissSearch);
    return () => document.removeEventListener('mousedown', dismissSearch);
  }, []);
  return (
    <form
      ref={searchBoxRef}
      className="header-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        setSearchOpen(false);
        navigate(`/products?search=${encodeURIComponent(search)}`);
      }}
    >
      <Search size={18} aria-hidden="true" />
      <input
        aria-label="Tìm kiếm sản phẩm"
        placeholder="Tìm laptop, linh kiện…"
        maxLength={100}
        value={search}
        onChange={(e) => {
          inputFocused.current = true;
          setSearch(e.target.value);
        }}
        onFocus={() => {
          inputFocused.current = true;
          if (search.trim().length >= 2) setSearchOpen(true);
        }}
        onBlur={() => {
          inputFocused.current = false;
          setTimeout(() => setSearchOpen(false), 200);
        }}
      />
      {searchOpen && search.trim().length >= 2 && (
        <div className="search-dropdown-menu" role="listbox" aria-label="Gợi ý tìm kiếm">
          {searchLoading ? (
            <div className="search-dropdown-loading">
              <span className="spinner" /> Đang tìm thiết bị…
            </div>
          ) : searchSuggestions.length > 0 ? (
            <>
              <div className="search-dropdown-header">
                Gợi ý thiết bị ({searchSuggestions.length})
              </div>
              {searchSuggestions.map((p) => (
                <Link
                  key={p._id}
                  to={`/products/${p._id}`}
                  className="search-dropdown-item"
                  onClick={() => setSearchOpen(false)}
                >
                  <div className="search-item-thumb">
                    {p.imageUrl ? (
                      <img src={p.imageUrl} alt="" loading="lazy" />
                    ) : (
                      <Package size={20} />
                    )}
                  </div>
                  <div className="search-item-info">
                    <span className="search-item-title">{p.name}</span>
                    <span className="search-item-price">
                      {p.price > 0 ? money(p.price) : 'Liên hệ báo giá'}
                    </span>
                  </div>
                  <span className={`search-item-stock ${p.stock > 0 ? 'in-stock' : 'out-stock'}`}>
                    {p.stock > 0 ? 'Còn hàng' : 'Hết hàng'}
                  </span>
                </Link>
              ))}
              <button type="submit" className="search-dropdown-all">
                Xem tất cả kết quả cho "{search.trim()}" <ArrowRight size={14} />
              </button>
            </>
          ) : (
            <div className="search-dropdown-empty">
              <p>Không tìm thấy thiết bị khớp với "{search.trim()}".</p>
              <button type="submit" className="text-link">
                Xem tất cả thiết bị
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
