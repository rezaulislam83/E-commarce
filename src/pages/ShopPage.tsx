import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatNumber, pickLocalized } from '../../shared/commerce';
import type { Product } from '../../shared/types';
import { ProductCard } from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface ProductListResponse {
  items: Product[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  facets: { sizes: string[]; colors: string[] };
}

export function ShopPage() {
  const { lang, dict, categories, route } = useApp();

  const initialCategory = useMemo(() => {
    const query = route.includes('?') ? route.slice(route.indexOf('?')) : '';
    return new URLSearchParams(query).get('category') || '';
  }, [route]);

  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [discountOnly, setDiscountOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ProductListResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCategory(initialCategory);
    setPage(1);
  }, [initialCategory]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    if (size) params.set('size', size);
    if (color) params.set('color', color);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (discountOnly) params.set('discountOnly', 'true');
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('limit', '9');

    apiRequest<ProductListResponse>(`/api/products?${params.toString()}`)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, search, size, color, minPrice, maxPrice, discountOnly, sort, page]);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const resetFilters = () => {
    setCategory('');
    setSearch('');
    setSize('');
    setColor('');
    setMinPrice('');
    setMaxPrice('');
    setDiscountOnly(false);
    setSort('newest');
    setPage(1);
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E6EB]">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#141619]">
            {dict.shop.title}
          </h1>
          <p className="mt-1 text-sm text-[#525866] tabular-nums">
            {data ? `${formatNumber(data.pagination.total, lang)} ${dict.shop.resultsCount}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#525866] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={dict.shop.searchPlaceholder}
              aria-label={dict.shop.searchPlaceholder}
              className="pl-9 pr-3 py-2 w-64 text-sm border border-[#E4E6EB] rounded-md focus:outline-none focus:border-[#0F4C3A]"
            />
          </div>

          <select
            aria-label={dict.shop.sortBy}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md bg-white focus:outline-none focus:border-[#0F4C3A]"
          >
            <option value="newest">{dict.shop.sortNewest}</option>
            <option value="price_asc">{dict.shop.sortPriceAsc}</option>
            <option value="price_desc">{dict.shop.sortPriceDesc}</option>
            <option value="popular">{dict.shop.sortPopular}</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filter Sidebar */}
        <aside className="lg:col-span-3 space-y-6">
          <div>
            <label htmlFor="filter-category" className="block text-xs font-semibold text-[#141619] mb-2">
              {dict.shop.category}
            </label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md bg-white"
            >
              <option value="">{dict.shop.allCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {pickLocalized(c.name, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-size" className="block text-xs font-semibold text-[#141619] mb-2">
              {dict.shop.size}
            </label>
            <select
              id="filter-size"
              value={size}
              onChange={(e) => {
                setSize(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md bg-white"
            >
              <option value="">{dict.shop.allSizes}</option>
              {(data?.facets.sizes ?? ['S', 'M', 'L', 'XL', 'Free Size']).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-color" className="block text-xs font-semibold text-[#141619] mb-2">
              {dict.shop.color}
            </label>
            <select
              id="filter-color"
              value={color}
              onChange={(e) => {
                setColor(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md bg-white"
            >
              <option value="">{dict.shop.allColors}</option>
              {(data?.facets.colors ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#141619] mb-2">
              {dict.shop.priceRange}
            </span>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder={dict.shop.minPrice}
                aria-label={dict.shop.minPrice}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder={dict.shop.maxPrice}
                aria-label={dict.shop.maxPrice}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#141619] cursor-pointer">
            <input
              type="checkbox"
              checked={discountOnly}
              onChange={(e) => {
                setDiscountOnly(e.target.checked);
                setPage(1);
              }}
              className="w-4 h-4 accent-[#0F4C3A]"
            />
            <span>{dict.shop.onlyDiscount}</span>
          </label>

          <button
            type="button"
            onClick={resetFilters}
            className="w-full py-2 px-4 text-xs font-semibold border border-[#E4E6EB] rounded-md text-[#141619] hover:bg-[#F7F7F5] transition-colors cursor-pointer"
          >
            {dict.shop.clearFilters}
          </button>
        </aside>

        {/* Product Grid */}
        <section className="lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="animate-pulse space-y-3">
                  <div className="aspect-[3/4] bg-[#F7F7F5] rounded-md" />
                  <div className="h-4 w-3/4 bg-[#F7F7F5] rounded" />
                  <div className="h-4 w-1/3 bg-[#F7F7F5] rounded" />
                </div>
              ))}
            </div>
          ) : data && data.items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} category={categoryMap.get(p.categoryId)} />
                ))}
              </div>

              {data.pagination.totalPages > 1 && (
                <div className="mt-12 flex items-center justify-between border-t border-[#E4E6EB] pt-6">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-4 py-2 text-sm border border-[#E4E6EB] rounded-md disabled:opacity-40 cursor-pointer"
                  >
                    {dict.shop.previous}
                  </button>
                  <span className="text-sm text-[#525866] tabular-nums">
                    {dict.shop.page} {formatNumber(data.pagination.page, lang)} {dict.shop.of}{' '}
                    {formatNumber(data.pagination.totalPages, lang)}
                  </span>
                  <button
                    type="button"
                    disabled={page >= data.pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(data.pagination.totalPages, p + 1))}
                    className="px-4 py-2 text-sm border border-[#E4E6EB] rounded-md disabled:opacity-40 cursor-pointer"
                  >
                    {dict.shop.next}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="py-20 text-center border border-[#E4E6EB] rounded-lg bg-[#F7F7F5]">
              <p className="text-base text-[#525866]">{dict.shop.noProducts}</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-5 py-2 text-sm font-medium bg-[#141619] text-white rounded-md cursor-pointer"
              >
                {dict.shop.clearFilters}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
