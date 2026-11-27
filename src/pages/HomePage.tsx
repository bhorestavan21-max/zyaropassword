import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Banknote, RefreshCw, ShieldCheck, Truck } from 'lucide-react';
import { HeroSection } from '../components/HeroSection';
import { BannerCarousel } from '../components/BannerCarousel';
import { TestimonialsMarquee } from '../components/TestimonialsMarquee';
import { FaqAccordion } from '../components/FaqAccordion';
import { ProductCard, ProductGridSkeleton } from '../components/ProductCard';
import { ProductVisual } from '../components/ProductVisual';
import { useStore } from '../context/StoreContext';
import {
  fetchFaqs,
  fetchHomeBanners,
  fetchProducts,
  fetchTestimonials,
} from '../lib/catalog';
import type { BannerSlide, FaqItem, Product, TestimonialItem } from '../types/store';

export function HomePage() {
  const { categories, categoriesLoading, categoriesError, refreshCategories } = useStore();
  const [activeTab, setActiveTab] = useState<'new' | 'best'>('new');

  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [banners, setBanners] = useState<BannerSlide[]>([]);
  const [bannersLoading, setBannersLoading] = useState(true);
  const [bannersError, setBannersError] = useState<string | null>(null);

  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(true);
  const [testimonialsError, setTestimonialsError] = useState<string | null>(null);

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [faqsLoading, setFaqsLoading] = useState(true);
  const [faqsError, setFaqsError] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError(null);
    try {
      const [newData, bestData] = await Promise.all([
        fetchProducts({ newArrivals: true }),
        fetchProducts({ bestSellers: true }),
      ]);
      setNewArrivals(newData.slice(0, 8));
      setBestSellers(bestData.slice(0, 8));
    } catch (err) {
      setProductsError(err instanceof Error ? err.message : 'Unable to load products.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const loadBanners = useCallback(async () => {
    setBannersLoading(true);
    setBannersError(null);
    try {
      setBanners(await fetchHomeBanners());
    } catch (err) {
      setBannersError(err instanceof Error ? err.message : 'Unable to load banners.');
    } finally {
      setBannersLoading(false);
    }
  }, []);

  const loadTestimonials = useCallback(async () => {
    setTestimonialsLoading(true);
    setTestimonialsError(null);
    try {
      setTestimonials(await fetchTestimonials());
    } catch (err) {
      setTestimonialsError(err instanceof Error ? err.message : 'Unable to load testimonials.');
    } finally {
      setTestimonialsLoading(false);
    }
  }, []);

  const loadFaqs = useCallback(async () => {
    setFaqsLoading(true);
    setFaqsError(null);
    try {
      setFaqs(await fetchFaqs());
    } catch (err) {
      setFaqsError(err instanceof Error ? err.message : 'Unable to load FAQs.');
    } finally {
      setFaqsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
    loadBanners();
    loadTestimonials();
    loadFaqs();
  }, [loadProducts, loadBanners, loadTestimonials, loadFaqs]);

  const displayedProducts = activeTab === 'new' ? newArrivals : bestSellers;

  return (
    <div className="bg-white">
      {/* 1. HERO */}
      <HeroSection />

      {/* 2. SHOP BY CATEGORY (5 large image cards) */}
      <section aria-labelledby="categories-heading" className="max-w-[1440px] mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <div className="flex items-end justify-between mb-8">
          <h2
            id="categories-heading"
            className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-[#0A0A0A]"
          >
            Shop by Category
          </h2>
          <Link
            to="/shop"
            className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A0A0A] hover:underline underline-offset-4 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            Shop All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="aspect-[4/5] bg-zinc-200 animate-pulse" />
            ))}
          </div>
        ) : categoriesError ? (
          <div className="border border-zinc-200 bg-[#F4F4F5] p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-600 mb-3">
              {categoriesError}
            </p>
            <button
              type="button"
              onClick={refreshCategories}
              className="px-5 py-2.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="group relative aspect-[4/5] bg-[#F4F4F5] overflow-hidden block"
              >
                {cat.imageUrl ? (
                  <img
                    src={cat.imageUrl}
                    alt={`ZYARO ${cat.name}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                ) : (
                  <ProductVisual
                    url={null}
                    alt={`ZYARO ${cat.name}`}
                    isPlaceholder
                    categorySlug={cat.slug}
                    productName={cat.name}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 flex items-end justify-between text-white">
                  <div>
                    <div className="font-display text-2xl uppercase tracking-wide leading-none">
                      {cat.name}
                    </div>
                    <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-200 group-hover:underline underline-offset-4">
                      Shop
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. NEW ARRIVALS / BEST SELLERS */}
      <section aria-label="Featured Drops" className="max-w-[1440px] mx-auto px-4 sm:px-8 pb-20 sm:pb-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-200 pb-4 mb-8">
          <div className="flex items-center gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`font-display text-3xl sm:text-4xl uppercase tracking-tight transition-colors cursor-pointer pb-1 border-b-2 ${
                activeTab === 'new'
                  ? 'text-[#0A0A0A] border-[#0A0A0A]'
                  : 'text-zinc-400 border-transparent hover:text-[#0A0A0A]'
              }`}
            >
              New Arrivals
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('best')}
              className={`font-display text-3xl sm:text-4xl uppercase tracking-tight transition-colors cursor-pointer pb-1 border-b-2 ${
                activeTab === 'best'
                  ? 'text-[#0A0A0A] border-[#0A0A0A]'
                  : 'text-zinc-400 border-transparent hover:text-[#0A0A0A]'
              }`}
            >
              Best Sellers
            </button>
          </div>

          <Link
            to={activeTab === 'new' ? '/new-drops' : '/shop?sort=best_sellers'}
            className="text-xs font-bold uppercase tracking-[0.16em] text-[#0A0A0A] hover:underline underline-offset-4 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {productsLoading ? (
          <ProductGridSkeleton count={8} columnsClass="grid-cols-2 lg:grid-cols-4" />
        ) : productsError ? (
          <div className="border border-zinc-200 bg-[#F4F4F5] p-8 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-600 mb-3">
              {productsError}
            </p>
            <button
              type="button"
              onClick={loadProducts}
              className="px-5 py-2.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="border border-zinc-200 bg-[#F4F4F5] p-8 text-center text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500">
            No products available in this collection right now.
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-10">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 4. BANNER CAROUSEL */}
      <BannerCarousel
        slides={banners}
        loading={bannersLoading}
        error={bannersError}
        onRetry={loadBanners}
      />

      {/* 5. WHY ZYARO */}
      <section aria-label="Why ZYARO" className="border-b border-zinc-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-16 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-2">
            <ShieldCheck className="h-6 w-6 text-[#0A0A0A]" strokeWidth={1.6} />
            <h3 className="font-display text-2xl uppercase tracking-tight text-[#0A0A0A]">
              Premium Fabric
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600">
              Sweat-wicking 4-way stretch engineered for high output.
            </p>
          </div>

          <div className="space-y-2">
            <Truck className="h-6 w-6 text-[#0A0A0A]" strokeWidth={1.6} />
            <h3 className="font-display text-2xl uppercase tracking-tight text-[#0A0A0A]">
              Free Shipping above ₹999
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600">
              Same-day dispatch across India on orders over ₹999.
            </p>
          </div>

          <div className="space-y-2">
            <RefreshCw className="h-6 w-6 text-[#0A0A0A]" strokeWidth={1.6} />
            <h3 className="font-display text-2xl uppercase tracking-tight text-[#0A0A0A]">
              Easy Returns
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600">
              30-day doorstep pickup for hassle-free size exchanges.
            </p>
          </div>

          <div className="space-y-2">
            <Banknote className="h-6 w-6 text-[#0A0A0A]" strokeWidth={1.6} />
            <h3 className="font-display text-2xl uppercase tracking-tight text-[#0A0A0A]">
              Cash on Delivery
            </h3>
            <p className="text-xs sm:text-sm text-zinc-600">
              Pay by cash or UPI QR at your doorstep nationwide.
            </p>
          </div>
        </div>
      </section>

      {/* 6. TESTIMONIALS (MOVING MARQUEE) */}
      <TestimonialsMarquee
        items={testimonials}
        loading={testimonialsLoading}
        error={testimonialsError}
        onRetry={loadTestimonials}
      />

      {/* 7. FAQ ACCORDION */}
      <FaqAccordion
        items={faqs}
        loading={faqsLoading}
        error={faqsError}
        onRetry={loadFaqs}
      />

      {/* 8. FOOTER rendered in App shell */}
    </div>
  );
}
