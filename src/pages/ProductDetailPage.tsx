import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Heart, Ruler, Star, Truck, X } from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import { fetchProductBySlug } from '../lib/catalog';
import { checkPincodeServiceability } from '../lib/checkout';
import type { Product, Review } from '../types/store';

interface ParsedSizeChart {
  unit?: string;
  headers: string[];
  rows: Array<Record<string, string>>;
  note?: string;
}

function parseSizeChart(raw: unknown): ParsedSizeChart | null {
  if (!raw) return null;

  let unit: string | undefined;
  let note: string | undefined;
  let rawRows: Array<Record<string, unknown>> = [];
  let explicitColumns: string[] | undefined;

  if (Array.isArray(raw)) {
    rawRows = raw.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
  } else if (typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.unit === 'string' && obj.unit.trim()) unit = obj.unit.trim();
    if (typeof obj.note === 'string' && obj.note.trim()) note = obj.note.trim();
    if (Array.isArray(obj.columns)) {
      explicitColumns = obj.columns.map((c) => String(c));
    }
    if (Array.isArray(obj.rows)) {
      rawRows = obj.rows.filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
    } else {
      // Handle map keyed by size e.g. { XS: { chest: '33-35' }, ... }
      const entries = Object.entries(obj).filter(
        ([k, v]) =>
          k !== 'unit' &&
          k !== 'note' &&
          k !== 'columns' &&
          Boolean(v && typeof v === 'object' && !Array.isArray(v))
      );
      if (entries.length > 0) {
        rawRows = entries.map(([sizeKey, metrics]) => ({
          size: sizeKey,
          ...(metrics as Record<string, unknown>),
        }));
      }
    }
  }

  if (rawRows.length === 0) {
    return note ? { unit, headers: [], rows: [], note } : null;
  }

  const headerSet = new Set<string>();
  if (explicitColumns && explicitColumns.length > 0) {
    explicitColumns.forEach((c) => headerSet.add(c));
  } else {
    rawRows.forEach((r) => {
      Object.keys(r).forEach((k) => headerSet.add(k));
    });
  }

  const headers = Array.from(headerSet);
  const rows = rawRows.map((r) => {
    const mapped: Record<string, string> = {};
    headers.forEach((h) => {
      const val = r[h] ?? r[h.toLowerCase()];
      mapped[h] = val !== undefined && val !== null ? String(val) : '—';
    });
    return mapped;
  });

  return { unit, headers, rows, note };
}

function ProductDetailSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      <div className="h-3 w-48 bg-zinc-200 animate-pulse mb-8" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/5] w-full bg-zinc-200 animate-pulse" />
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="aspect-[4/5] bg-zinc-200 animate-pulse" />
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <div className="h-3 w-32 bg-zinc-200 animate-pulse" />
            <div className="h-12 w-3/4 bg-zinc-200 animate-pulse" />
            <div className="h-7 w-28 bg-zinc-200 animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-full bg-zinc-200 animate-pulse" />
            <div className="h-3.5 w-5/6 bg-zinc-200 animate-pulse" />
          </div>
          <div className="flex gap-2.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-9 w-9 bg-zinc-200 animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-4 gap-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-11 bg-zinc-200 animate-pulse" />
            ))}
          </div>
          <div className="h-14 w-full bg-zinc-200 animate-pulse" />
        </div>
      </div>
    </div>
  );
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addToCart, toggleWishlist, wishlistIds, user, showToast, categories } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedColour, setSelectedColour] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Pincode delivery checker
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<{
    serviceable: boolean;
    message: string;
  } | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!slug) {
      setProduct(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    setActiveImageIdx(0);
    setReviews([]);
    try {
      const found = await fetchProductBySlug(slug);
      setProduct(found);
      if (found && found.variants.length > 0) {
        const firstInStock = found.variants.find((v) => v.stock > 0) || found.variants[0];
        setSelectedColour(firstInStock.colour);
        setSelectedSize(firstInStock.size);
      }
    } catch (err) {
      setProduct(null);
      setError(err instanceof Error ? err.message : 'Unable to load product.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const colours = useMemo(() => {
    if (!product) return [];
    const seen = new Map<string, string>();
    for (const v of product.variants) {
      if (!seen.has(v.colour)) seen.set(v.colour, v.colourHex);
    }
    return Array.from(seen.entries()).map(([name, hex]) => ({ name, hex }));
  }, [product]);

  const sizesForColour = useMemo(() => {
    if (!product) return [];
    return product.variants.filter((v) => v.colour === selectedColour);
  }, [product, selectedColour]);

  const handleColourSelect = (colourName: string) => {
    setSelectedColour(colourName);
    if (!product) return;
    const matching = product.variants.filter((v) => v.colour === colourName);
    const keepCurrent = matching.find((v) => v.size === selectedSize && v.stock > 0);
    if (keepCurrent) return;
    const firstAvailable = matching.find((v) => v.stock > 0) || matching[0];
    if (firstAvailable) {
      setSelectedSize(firstAvailable.size);
    }
  };

  const activeVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.colour === selectedColour && v.size === selectedSize) ||
      sizesForColour.find((v) => v.stock > 0) ||
      sizesForColour[0] ||
      null
    );
  }, [product, selectedColour, selectedSize, sizesForColour]);

  const sizeChart = useMemo(() => {
    if (!product) return null;
    const raw =
      product.categorySizeChart ??
      categories.find((c) => c.slug === product.categorySlug)?.sizeChart ??
      null;
    return parseSizeChart(raw);
  }, [product, categories]);

  const handlePincodeCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pincode.trim()) return;
    setCheckingPin(true);
    setPincodeResult(null);
    try {
      const res = await checkPincodeServiceability(pincode.trim());
      setPincodeResult({
        serviceable: res.serviceable,
        message: res.message,
      });
    } catch {
      setPincodeResult({ serviceable: false, message: 'Unable to check pincode.' });
    } finally {
      setCheckingPin(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    const newReview: Review = {
      id: `${Date.now()}`,
      productId: product.id,
      userId: user?.id ?? null,
      authorName: (user?.name || reviewName || 'Verified Athlete').trim(),
      rating: reviewRating,
      title: reviewTitle.trim(),
      comment: reviewComment.trim(),
      verifiedPurchase: Boolean(user),
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [newReview, ...prev]);
    setReviewTitle('');
    setReviewComment('');
    setReviewName('');
    showToast('Review published');
    setSubmittingReview(false);
  };

  if (loading) return <ProductDetailSkeleton />;

  if (error) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center">
        <h1 className="font-display text-4xl font-bold uppercase mb-3">Unable to Load Product</h1>
        <p className="text-sm text-zinc-600 mb-6">{error}</p>
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={loadProduct}
            className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            Try Again
          </button>
          <Link to="/shop" className="text-xs font-bold uppercase tracking-[0.16em] underline">
            Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center">
        <h1 className="font-display text-4xl font-bold uppercase mb-3">Product Not Found</h1>
        <Link to="/shop" className="text-xs font-bold uppercase tracking-[0.16em] underline">
          Return to Shop
        </Link>
      </div>
    );
  }

  const isSaved = wishlistIds.includes(product.id);
  const effectivePrice = product.discountPrice ?? product.price;
  const hasDiscount = product.discountPrice !== null && product.discountPrice < product.price;
  const discountPct = hasDiscount
    ? Math.round(((product.price - effectivePrice) / product.price) * 100)
    : 0;
  const activeImage = product.images[activeImageIdx] ?? product.images[0] ?? null;
  const stock = activeVariant?.stock ?? 0;

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : product.ratingAvg
      ? product.ratingAvg.toFixed(1)
      : null;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 mb-8 flex items-center gap-2">
        <Link to="/" className="hover:text-[#0A0A0A]">Home</Link>
        <span>/</span>
        <Link to={`/category/${product.categorySlug}`} className="hover:text-[#0A0A0A]">
          {product.categoryName}
        </Link>
        <span>/</span>
        <span className="text-[#0A0A0A] truncate">{product.name}</span>
      </nav>

      {/* Main Split: Sticky Gallery Left, Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/5] w-full bg-[#F4F4F5] overflow-hidden">
            <ProductVisual
              url={activeImage?.url ?? null}
              alt={activeImage?.altText ?? product.name}
              isPlaceholder={activeImage ? activeImage.isPlaceholder || !activeImage.url : true}
              viewLabel={activeImage?.viewLabel}
              categorySlug={product.categorySlug}
              productName={product.name}
              loading="eager"
            />
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`aspect-[4/5] bg-[#F4F4F5] overflow-hidden border transition-colors cursor-pointer ${
                    activeImageIdx === idx ? 'border-[#0A0A0A] ring-1 ring-[#0A0A0A]' : 'border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <ProductVisual
                    url={img.url}
                    alt={img.altText}
                    isPlaceholder={img.isPlaceholder || !img.url}
                    viewLabel={img.viewLabel}
                    categorySlug={product.categorySlug}
                    productName={img.altText}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-2">
              <span>
                {product.categorySlug.toLowerCase() === 'bags' || product.categoryName.toLowerCase() === 'bags'
                  ? product.categoryName.toUpperCase()
                  : `${product.gender === 'unisex' ? 'UNISEX' : product.gender.toUpperCase()} · ${product.categoryName.toUpperCase()}`}
              </span>
              {avgRating && (
                <span className="inline-flex items-center gap-1 text-[#0A0A0A] tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {avgRating} ({reviews.length})
                </span>
              )}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-[#0A0A0A] leading-[0.98]">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-bold text-[#0A0A0A]">
                ₹{effectivePrice.toLocaleString('en-IN')}
              </span>
              {hasDiscount && (
                <>
                  <span className="text-base text-zinc-400 line-through">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                    SAVE {discountPct}%
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-zinc-500 mt-1">Inclusive of all taxes (12% GST included)</p>
          </div>

          {product.description && (
            <p className="text-sm text-zinc-700 leading-relaxed">{product.description}</p>
          )}

          {/* Colour Selection */}
          {colours.length > 0 && (
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.14em] mb-2.5">
                Colour: <span className="font-medium text-zinc-600">{selectedColour}</span>
              </div>
              <div className="flex items-center gap-2.5">
                {colours.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => handleColourSelect(c.name)}
                    aria-label={`Select colour ${c.name}`}
                    className={`h-9 w-9 border flex items-center justify-center cursor-pointer transition-transform ${
                      selectedColour === c.name
                        ? 'border-[#0A0A0A] ring-2 ring-[#0A0A0A] ring-offset-2'
                        : 'border-zinc-300'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Size Selection + Size Guide */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-[0.14em]">
                Select Size
              </span>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-600 hover:text-[#0A0A0A] underline underline-offset-4 cursor-pointer"
              >
                <Ruler className="h-3.5 w-3.5" />
                Size Guide
              </button>
            </div>

            {sizesForColour.length > 0 ? (
              <div className="grid grid-cols-4 gap-2">
                {sizesForColour.map((v) => {
                  const isOut = v.stock === 0;
                  const isSelected = !isOut && selectedSize === v.size;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      disabled={isOut}
                      onClick={() => {
                        if (!isOut) setSelectedSize(v.size);
                      }}
                      title={isOut ? `${v.size} — Sold out` : `Select size ${v.size}`}
                      className={`py-3 text-xs font-bold uppercase tracking-wider border transition-colors ${
                        isOut
                          ? 'border-zinc-200 bg-zinc-100 text-zinc-400 line-through cursor-not-allowed'
                          : isSelected
                          ? 'border-[#0A0A0A] bg-[#0A0A0A] text-white cursor-pointer'
                          : 'border-zinc-300 bg-white text-[#0A0A0A] hover:border-[#0A0A0A] cursor-pointer'
                      }`}
                    >
                      {v.size}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">No size variants available.</p>
            )}

            {/* Explicit Stock Status Indicator */}
            {activeVariant && (
              <div className="mt-2.5 text-xs font-semibold">
                {stock === 0 ? (
                  <span className="text-[#DC2626] uppercase tracking-wider">Sold out</span>
                ) : stock < 5 ? (
                  <span className="text-[#DC2626] uppercase tracking-wider">
                    Only {stock} left
                  </span>
                ) : (
                  <span className="text-zinc-600 uppercase tracking-wider">
                    In stock · Ready to dispatch
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              disabled={!activeVariant || stock === 0}
              onClick={() => {
                if (!activeVariant || activeVariant.stock === 0) return;
                const primary = product.images[0];
                addToCart({
                  productId: product.id,
                  variantId: activeVariant.id,
                  slug: product.slug,
                  name: product.name,
                  categoryName: product.categoryName,
                  gender: product.gender,
                  size: activeVariant.size,
                  colour: activeVariant.colour,
                  colourHex: activeVariant.colourHex,
                  unitPrice: effectivePrice,
                  originalPrice: product.price,
                  quantity: 1,
                  maxStock: activeVariant.stock,
                  imageUrl: primary?.url ?? null,
                  isPlaceholder: primary ? primary.isPlaceholder || !primary.url : true,
                  hsnCode: product.hsnCode || '6109',
                });
              }}
              className="flex-1 py-4 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800 transition-colors disabled:bg-zinc-300 disabled:cursor-not-allowed cursor-pointer"
            >
              {!activeVariant || stock === 0 ? 'Sold Out' : 'Add to Bag'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="w-14 border border-zinc-300 flex items-center justify-center hover:border-[#0A0A0A] transition-colors cursor-pointer"
            >
              <Heart className="h-5 w-5" fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>

          {/* Pincode Delivery Check */}
          <div className="pt-4 border-t border-zinc-200">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] mb-2.5">
              <Truck className="h-4 w-4" />
              Check Delivery & COD Availability
            </div>
            <form onSubmit={handlePincodeCheck} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode (e.g. 560038)"
                className="flex-1 px-3.5 py-2.5 border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
              />
              <button
                type="submit"
                disabled={checkingPin}
                className="px-5 py-2.5 border border-[#0A0A0A] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#0A0A0A] hover:text-white transition-colors cursor-pointer"
              >
                {checkingPin ? 'Checking...' : 'Check'}
              </button>
            </form>
            {pincodeResult && (
              <p
                className={`mt-2 text-xs flex items-center gap-1.5 ${
                  pincodeResult.serviceable ? 'text-zinc-700' : 'text-[#DC2626]'
                }`}
              >
                {pincodeResult.serviceable && <Check className="h-3.5 w-3.5 shrink-0" />}
                <span>{pincodeResult.message}</span>
              </p>
            )}
          </div>

          {/* Product Details & Spec */}
          {(product.details.length > 0 || product.fabricSpec || product.fitType) && (
            <div className="pt-4 border-t border-zinc-200 space-y-4">
              {product.details.length > 0 && (
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A0A0A] mb-2.5">
                    Engineering & Details
                  </h2>
                  <ul className="space-y-2 text-sm text-zinc-700">
                    {product.details.map((d) => (
                      <li key={d} className="flex items-start gap-2">
                        <span className="text-zinc-400">·</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {(product.fabricSpec || product.fitType) && (
                <div className="grid grid-cols-2 gap-4 pt-2 text-xs border-t border-zinc-100">
                  {product.fabricSpec && (
                    <div>
                      <div className="uppercase tracking-[0.14em] text-zinc-400 font-semibold">Fabric</div>
                      <div className="mt-1 text-[#0A0A0A] font-medium">{product.fabricSpec}</div>
                    </div>
                  )}
                  {product.fitType && (
                    <div>
                      <div className="uppercase tracking-[0.14em] text-zinc-400 font-semibold">Fit</div>
                      <div className="mt-1 text-[#0A0A0A] font-medium">{product.fitType}</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Reviews & Ratings Section */}
      <section aria-labelledby="reviews-heading" className="mt-20 pt-14 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h2 id="reviews-heading" className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight">
              Athlete Reviews
            </h2>
            <p className="mt-2 text-sm text-zinc-600 tabular-nums">
              {reviews.length > 0
                ? `${avgRating} out of 5 stars based on ${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}.`
                : 'Be the first athlete to review this piece.'}
            </p>
          </div>

          <form onSubmit={handleReviewSubmit} className="p-6 bg-[#F5F5F5] border border-zinc-200 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-[0.16em]">Write a Review</h3>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1.5">Rating</label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${star <= reviewRating ? 'fill-[#0A0A0A] text-[#0A0A0A]' : 'text-zinc-300'}`}
                    />
                  </button>
                ))}
              </div>
            </div>
            {!user && (
              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">Your Name</label>
                <input
                  type="text"
                  required
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Headline</label>
              <input
                type="text"
                required
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="e.g. Locked-in fit on track intervals"
                className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 mb-1">Review</label>
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share fit, comfort, and breathability feedback..."
                className="w-full px-3.5 py-2.5 bg-white border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
            >
              {submittingReview ? 'Submitting...' : 'Submit Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 divide-y divide-zinc-200">
          {reviews.length === 0 ? (
            <div className="py-12 border border-zinc-200 bg-[#F4F4F5] px-6 text-center text-sm text-zinc-600">
              No reviews yet for {product.name}.
            </div>
          ) : (
            reviews.map((rev) => (
              <article key={rev.id} className="py-6 first:pt-0">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3.5 w-3.5 ${i < rev.rating ? 'fill-[#0A0A0A] text-[#0A0A0A]' : 'text-zinc-300'}`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-zinc-400">
                    {new Date(rev.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-[#0A0A0A]">{rev.title}</h3>
                <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{rev.comment}</p>
                <div className="mt-2.5 text-xs text-zinc-500">
                  {rev.authorName}
                  {rev.verifiedPurchase && ' · Verified Athlete'}
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Size Guide Modal (driven by categories.size_chart jsonb) */}
      {sizeGuideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ZYARO Size Guide"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-white max-w-lg w-full p-6 sm:p-8 border border-zinc-200 space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
              <h2 className="font-display text-2xl font-extrabold uppercase">
                {product.categoryName} Size Guide{sizeChart?.unit ? ` (${sizeChart.unit})` : ''}
              </h2>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                aria-label="Close size guide"
                className="p-1.5 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {sizeChart && sizeChart.rows.length > 0 ? (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left tabular-nums">
                    <thead>
                      <tr className="border-b border-zinc-200 text-xs uppercase text-zinc-500">
                        {sizeChart.headers.map((header) => (
                          <th key={header} className="py-2 pr-4">
                            {header.replace(/_/g, ' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {sizeChart.rows.map((row, idx) => (
                        <tr key={idx}>
                          {sizeChart.headers.map((header, colIdx) => (
                            <td
                              key={header}
                              className={`py-2.5 pr-4 ${colIdx === 0 ? 'font-semibold' : ''}`}
                            >
                              {row[header]}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {sizeChart.note && <p className="text-xs text-zinc-500">{sizeChart.note}</p>}
              </>
            ) : (
              <p className="text-sm text-zinc-600">
                {sizeChart?.note ||
                  'This item follows standard dimensions listed under Engineering & Details.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
