import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import type { Product } from '../types/store';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from './ProductVisual';

export function ProductCard({ product }: { product: Product }) {
  const { wishlistIds, toggleWishlist } = useStore();
  const isSaved = wishlistIds.includes(product.id);
  const primaryImage = product.images[0];

  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const effectivePrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice !== null && product.discountPrice < product.price;

  return (
    <article className="flex flex-col">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F4F4F5]">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ProductVisual
            url={primaryImage?.url ?? null}
            alt={primaryImage?.altText ?? product.name}
            isPlaceholder={primaryImage ? primaryImage.isPlaceholder || !primaryImage.url : true}
            viewLabel={primaryImage?.viewLabel}
            categorySlug={product.categorySlug}
            productName={product.name}
          />
        </Link>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            toggleWishlist(product.id);
          }}
          aria-label={isSaved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 h-10 w-10 bg-white/90 backdrop-blur-sm flex items-center justify-center text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white transition-colors cursor-pointer"
        >
          <Heart className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="pt-3.5 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
          <span>
            {product.categorySlug.toLowerCase() === 'bags' || product.categoryName.toLowerCase() === 'bags'
              ? product.categoryName.toUpperCase()
              : `${product.gender === 'unisex' ? 'UNISEX' : product.gender.toUpperCase()} · ${product.categoryName.toUpperCase()}`}
          </span>
          {product.variants.length > 0 && totalStock === 0 ? (
            <span className="text-[#DC2626]">OUT OF STOCK</span>
          ) : hasDiscount ? (
            <span className="text-[#DC2626]">SALE</span>
          ) : product.isNewArrival ? (
            <span className="text-[#0A0A0A]">NEW</span>
          ) : null}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="text-[15px] font-semibold text-[#0A0A0A] hover:underline underline-offset-4 leading-snug"
        >
          {product.name}
        </Link>

        <div className="flex items-baseline gap-2 tabular-nums text-[15px]">
          <span className="font-semibold text-[#0A0A0A]">
            ₹{effectivePrice.toLocaleString('en-IN')}
          </span>
          {hasDiscount && (
            <span className="text-xs text-zinc-400 line-through">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({
  count = 8,
  columnsClass = 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4',
}: {
  count?: number;
  columnsClass?: string;
}) {
  return (
    <div className={`grid ${columnsClass} gap-x-4 sm:gap-x-6 gap-y-10`} aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex flex-col">
          <div className="aspect-[4/5] w-full bg-zinc-200 animate-pulse" />
          <div className="pt-3.5 space-y-2">
            <div className="h-2.5 w-1/2 bg-zinc-200 animate-pulse" />
            <div className="h-4 w-4/5 bg-zinc-200 animate-pulse" />
            <div className="h-4 w-1/3 bg-zinc-200 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}
