import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard, ProductGridSkeleton } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { fetchAvailableVariantFilters, fetchProducts } from '../lib/catalog';
import type { Product } from '../types/store';

const PRICE_RANGES = [
  { label: 'All Prices', min: '', max: '' },
  { label: 'Under ₹2,500', min: '', max: '2500' },
  { label: '₹2,500 – ₹4,000', min: '2500', max: '4000' },
  { label: '₹4,000+', min: '4000', max: '' },
];

export function ShopPage({
  forcedGender,
  forcedCollection,
}: {
  forcedGender?: 'men' | 'women';
  forcedCollection?: 'new-drops' | 'sale';
}) {
  const { slug: categoryParam } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useStore();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [seenSizes, setSeenSizes] = useState<string[]>([]);
  const [seenColours, setSeenColours] = useState<string[]>([]);

  const selectedCategory = categoryParam || searchParams.get('category') || 'all';
  const selectedGender = forcedGender || searchParams.get('gender') || 'all';
  const selectedSize = searchParams.get('size') || 'all';
  const selectedColour = searchParams.get('colour') || 'all';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('search') || '';

  useEffect(() => {
    let active = true;
    fetchAvailableVariantFilters()
      .then(({ sizes, colours }) => {
        if (!active) return;
        setSeenSizes(sizes);
        setSeenColours(colours);
      })
      .catch(() => {
        // Fallback to variants extracted from loaded products
      });
    return () => {
      active = false;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchProducts({
        category: selectedCategory,
        gender: selectedGender,
        size: selectedSize,
        colour: selectedColour,
        minPrice,
        maxPrice,
        newArrivals: forcedCollection === 'new-drops',
        onSale: forcedCollection === 'sale',
        sort,
        search,
      });
      setProducts(data);

      const extraSizes = new Set<string>();
      const extraColours = new Set<string>();
      for (const p of data) {
        for (const v of p.variants) {
          if (v.size) extraSizes.add(v.size);
          if (v.colour) extraColours.add(v.colour);
        }
      }
      if (extraSizes.size > 0) {
        setSeenSizes((prev) => Array.from(new Set([...prev, ...extraSizes])));
      }
      if (extraColours.size > 0) {
        setSeenColours((prev) => Array.from(new Set([...prev, ...extraColours])));
      }
    } catch (err) {
      setProducts([]);
      setError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setLoading(false);
    }
  }, [
    selectedCategory,
    selectedGender,
    selectedSize,
    selectedColour,
    minPrice,
    maxPrice,
    sort,
    search,
    forcedCollection,
  ]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const updatePriceRange = (min: string, max: string) => {
    const next = new URLSearchParams(searchParams);
    if (min) next.set('minPrice', min);
    else next.delete('minPrice');
    if (max) next.set('maxPrice', max);
    else next.delete('maxPrice');
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const pageTitle = useMemo(() => {
    if (forcedCollection === 'new-drops') return 'New Drops';
    if (forcedCollection === 'sale') return 'Season Sale · Up to 40% Off';
    if (forcedGender === 'men') return "Men's Performance";
    if (forcedGender === 'women') return "Women's Performance";
    const cat = categories.find((c) => c.slug === selectedCategory);
    if (cat) return cat.name;
    if (search) return `Search: "${search}"`;
    return 'All Performance Gear';
  }, [forcedGender, forcedCollection, categories, selectedCategory, search]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      {/* Header Row */}
      <div className="border-b border-zinc-200 pb-6 mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500 mb-2">
            ZYARO CATALOG · {loading ? '...' : `${products.length} ${products.length === 1 ? 'ITEM' : 'ITEMS'}`}
          </p>
          <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight text-[#0A0A0A]">
            {pageTitle}
          </h1>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className="px-4 py-2.5 border border-zinc-300 text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center gap-2 hover:border-[#0A0A0A] transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            {filtersOpen ? 'Hide Filters' : 'Filters'}
          </button>

          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => updateFilter('sort', e.target.value)}
            className="px-4 py-2.5 border border-zinc-300 text-xs font-semibold uppercase tracking-[0.14em] bg-white text-[#0A0A0A] focus:outline-none focus:border-[#0A0A0A] cursor-pointer"
          >
            <option value="newest">Sort: Newest</option>
            <option value="best_sellers">Best Sellers</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Filter Drawer / Bar */}
      {filtersOpen && (
        <div className="mb-10 p-6 bg-[#F5F5F5] border border-zinc-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          {!categoryParam && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 mb-2">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-zinc-300 text-xs font-medium text-[#0A0A0A]"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!forcedGender && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 mb-2">
                Gender
              </label>
              <select
                value={selectedGender}
                onChange={(e) => updateFilter('gender', e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-zinc-300 text-xs font-medium text-[#0A0A0A]"
              >
                <option value="all">Men & Women</option>
                <option value="men">Men</option>
                <option value="women">Women</option>
                <option value="unisex">Unisex (Bags)</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 mb-2">
              Size
            </label>
            <select
              value={selectedSize}
              onChange={(e) => updateFilter('size', e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-zinc-300 text-xs font-medium text-[#0A0A0A]"
            >
              <option value="all">All Sizes</option>
              {seenSizes.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 mb-2">
              Colour
            </label>
            <select
              value={selectedColour}
              onChange={(e) => updateFilter('colour', e.target.value)}
              className="w-full px-3 py-2.5 bg-white border border-zinc-300 text-xs font-medium text-[#0A0A0A]"
            >
              <option value="all">All Colours</option>
              {seenColours.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-[0.16em] text-zinc-500 mb-2">
              Price Range
            </label>
            <select
              value={`${minPrice}-${maxPrice}`}
              onChange={(e) => {
                const [mn, mx] = e.target.value.split('-');
                updatePriceRange(mn, mx);
              }}
              className="w-full px-3 py-2.5 bg-white border border-zinc-300 text-xs font-medium text-[#0A0A0A]"
            >
              {PRICE_RANGES.map((r) => (
                <option key={r.label} value={`${r.min}-${r.max}`}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-5 flex items-center justify-between pt-2 border-t border-zinc-200">
            <div className="flex items-center gap-2 flex-wrap">
              {search && (
                <button
                  type="button"
                  onClick={() => updateFilter('search', '')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A0A0A] underline cursor-pointer"
                >
                  Clear search "{search}"
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-600 hover:text-[#0A0A0A] underline underline-offset-4 cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : error ? (
        <div className="py-20 text-center border border-zinc-200 bg-[#F5F5F5] px-6">
          <p className="font-display text-3xl font-bold uppercase text-[#0A0A0A] mb-2">
            Unable to Load Catalog
          </p>
          <p className="text-sm text-zinc-600 mb-6">{error}</p>
          <button
            type="button"
            onClick={loadProducts}
            className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="py-24 text-center border border-zinc-200 bg-[#F5F5F5] px-6">
          <p className="font-display text-3xl font-bold uppercase text-[#0A0A0A] mb-2">
            No matching products found
          </p>
          <p className="text-sm text-zinc-600 mb-6">
            Try clearing one or more filters to browse the full ZYARO performance lineup.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            View All Products
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
