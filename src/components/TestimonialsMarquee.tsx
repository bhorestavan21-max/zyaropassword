import { Star } from 'lucide-react';
import type { TestimonialItem } from '../types/store';

function TestimonialCard({
  item,
  delaySeconds,
}: {
  item: TestimonialItem;
  delaySeconds: number;
}) {
  return (
    <div className="pr-5 shrink-0">
      <article
        className="zyaro-float-card w-[280px] sm:w-[340px] bg-white border border-zinc-200 shadow-sm p-6 flex flex-col justify-between gap-5 rounded-none"
        style={{ animationDelay: `${delaySeconds}s` }}
      >
        <div className="space-y-3">
          <div className="flex items-center gap-1" aria-label={`${item.rating} out of 5 stars`}>
            {Array.from({ length: item.rating }).map((_, idx) => (
              <Star key={idx} className="h-3.5 w-3.5 fill-[#DC2626] text-[#DC2626]" />
            ))}
          </div>
          <p className="text-sm text-zinc-700 leading-relaxed line-clamp-3">
            “{item.review}”
          </p>
        </div>

        <div className="flex items-end justify-between gap-3 pt-2 border-t border-zinc-100">
          <div>
            <div className="text-sm font-bold text-[#0A0A0A]">{item.name}</div>
            <div className="text-xs text-zinc-500">{item.city}</div>
          </div>
        </div>
      </article>
    </div>
  );
}

export function TestimonialsMarquee({
  items,
  loading = false,
  error = null,
  onRetry,
}: {
  items: TestimonialItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  if (!loading && !error && items.length === 0) return null;

  return (
    <section aria-labelledby="testimonials-heading" className="bg-white py-16 sm:py-24 overflow-hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 text-center mb-12 space-y-2">
        <h2
          id="testimonials-heading"
          className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-[#0A0A0A]"
        >
          WHAT ATHLETES SAY
        </h2>
        <p className="text-sm text-zinc-600">
          Real feedback from the ZYARO community.
        </p>
      </div>

      {loading ? (
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="border border-zinc-200 p-6 space-y-4 bg-white">
              <div className="h-3.5 w-24 bg-zinc-200 animate-pulse" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-zinc-200 animate-pulse" />
                <div className="h-3 w-5/6 bg-zinc-200 animate-pulse" />
                <div className="h-3 w-2/3 bg-zinc-200 animate-pulse" />
              </div>
              <div className="pt-2 border-t border-zinc-100 space-y-1.5">
                <div className="h-3.5 w-28 bg-zinc-200 animate-pulse" />
                <div className="h-3 w-16 bg-zinc-100 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="max-w-[600px] mx-auto px-4 text-center py-8 border border-zinc-200 bg-[#F4F4F5]">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-600 mb-3">
            {error}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-5 py-2 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      ) : (
        <div className="zyaro-marquee-container zyaro-marquee-mask w-full overflow-hidden motion-reduce:overflow-x-auto">
          <div className="zyaro-marquee-track flex w-max py-3 motion-reduce:px-4">
            {items.map((item, idx) => (
              <TestimonialCard
                key={`first-${item.id}`}
                item={item}
                delaySeconds={(idx % 8) * 0.55}
              />
            ))}
            <div className="flex motion-reduce:hidden" aria-hidden="true">
              {items.map((item, idx) => (
                <TestimonialCard
                  key={`second-${item.id}`}
                  item={item}
                  delaySeconds={(idx % 8) * 0.55}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
