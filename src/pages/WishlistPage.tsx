import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard, ProductGridSkeleton } from '../components/ProductCard';
import { fetchProductsByIds } from '../lib/catalog';
import type { Product } from '../types/store';

export function WishlistPage() {
  const { wishlistIds } = useStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSavedProducts = useCallback(async () => {
    if (wishlistIds.length === 0) {
      setProducts([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const items = await fetchProductsByIds(wishlistIds);
      setProducts(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load saved items.');
    } finally {
      setLoading(false);
    }
  }, [wishlistIds]);

  useEffect(() => {
    loadSavedProducts();
  }, [loadSavedProducts]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="border-b border-zinc-200 pb-5 mb-8 flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500 mb-1">
            SAVED ITEMS · {loading ? '...' : products.length}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            Wishlist
          </h1>
        </div>
        <Link
          to="/shop"
          className="text-xs font-bold uppercase tracking-[0.14em] hover:underline inline-flex items-center gap-1.5"
        >
          Continue Shopping
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {loading ? (
        <ProductGridSkeleton count={4} />
      ) : error ? (
        <div className="py-20 text-center border border-zinc-200 bg-[#F5F5F5] px-6">
          <p className="font-display text-3xl font-bold uppercase mb-2">Unable to Load Wishlist</p>
          <p className="text-sm text-zinc-600 mb-6">{error}</p>
          <button
            type="button"
            onClick={loadSavedProducts}
            className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="py-20 text-center border border-zinc-200 bg-[#F5F5F5] px-6">
          <p className="font-display text-3xl font-bold uppercase mb-2">No Saved Items Yet</p>
          <p className="text-sm text-zinc-600 mb-6">
            Tap the heart icon on any ZYARO item to save it here for quick access.
          </p>
          <Link
            to="/shop"
            className="inline-block px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em]"
          >
            Explore Gear
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
