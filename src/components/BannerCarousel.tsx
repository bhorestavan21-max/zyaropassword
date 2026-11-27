import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BannerSlide } from '../types/store';

interface BannerCarouselProps {
  slides: BannerSlide[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  autoSlideMs?: number;
}

export function BannerCarousel({
  slides,
  loading = false,
  error = null,
  onRetry,
  autoSlideMs = 5000,
}: BannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const total = slides.length;

  useEffect(() => {
    if (activeIndex >= total) {
      setActiveIndex(0);
    }
  }, [activeIndex, total]);

  const goNext = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total === 0) return;
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    if (paused || total <= 1) return;
    const timer = window.setInterval(() => {
      goNext();
    }, autoSlideMs);
    return () => window.clearInterval(timer);
  }, [paused, total, autoSlideMs, goNext]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;

    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  if (loading) {
    return (
      <section
        aria-label="Loading promotional banners"
        className="w-full my-2 min-h-[165px] sm:min-h-0 max-h-[210px] sm:max-h-[300px] md:max-h-[360px] lg:max-h-[420px] bg-zinc-200 animate-pulse"
        style={{ aspectRatio: '2007 / 783' }}
      />
    );
  }

  if (error) {
    return (
      <section
        aria-label="Promotional banners unavailable"
        className="w-full my-2 bg-[#F4F4F5] border-y border-zinc-200 py-10 px-4 text-center"
      >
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
      </section>
    );
  }

  if (total === 0) return null;

  return (
    <section
      aria-label="Promotional Banners"
      className="group relative w-full my-2 overflow-hidden select-none min-h-[210px] sm:min-h-0 max-h-[250px] sm:max-h-[320px] md:max-h-[360px] lg:max-h-[420px]"
      style={{ aspectRatio: '2007 / 783' }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {slides.map((slide, idx) => {
        const isActive = idx === activeIndex;
        const hasImage = Boolean(slide.imageUrl);
        const headingText = (slide.altText || '').trim();
        const buttonLabel = (slide.buttonText || '').trim() || 'EXPLORE NOW';

        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 w-full h-full transition-opacity duration-500 ease-out ${
              isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
            }`}
          >
            {hasImage ? (
              <>
                <picture className="block w-full h-full">
                  {slide.mobileImageUrl && (
                    <source media="(max-width: 767px)" srcSet={slide.mobileImageUrl} />
                  )}
                  <img
                    src={slide.imageUrl}
                    alt={headingText || 'ZYARO Featured'}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    fetchPriority={idx === 0 ? 'high' : 'auto'}
                    className="w-full h-full object-cover object-center block"
                    draggable={false}
                  />
                </picture>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-black/35 z-10 pointer-events-none"
                />
              </>
            ) : (
              <div className="w-full h-full bg-[#111111]" />
            )}

            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 sm:px-14 pb-4 sm:pb-0">
              <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-zinc-200 mb-1.5 sm:mb-2">
                ZYARO FEATURED
              </span>

              {headingText && (
                <h2 className="font-display font-extrabold text-xl sm:text-3xl md:text-4xl lg:text-5xl uppercase tracking-tight text-white max-w-3xl leading-[1.05]">
                  {headingText}
                </h2>
              )}

              <Link
                to={slide.buttonLink || '/shop'}
                tabIndex={isActive ? 0 : -1}
                className="mt-4 sm:mt-6 inline-flex items-center gap-1.5 sm:gap-2 bg-white text-[#0A0A0A] uppercase font-bold tracking-[0.12em] rounded-none px-4 py-2 text-[10px] sm:px-6 sm:py-2.5 sm:text-xs lg:px-7 lg:py-3 hover:bg-zinc-200 transition-colors duration-200 whitespace-nowrap"
              >
                <span>{buttonLabel}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        );
      })}

      {/* Desktop Hover Square Arrow Controls */}
      {total > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous banner slide"
            className="hidden md:flex items-center justify-center absolute left-4 top-1/2 -translate-y-1/2 z-30 h-9 w-9 bg-white/90 text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white rounded-none opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next banner slide"
            className="hidden md:flex items-center justify-center absolute right-4 top-1/2 -translate-y-1/2 z-30 h-9 w-9 bg-white/90 text-[#0A0A0A] hover:bg-[#0A0A0A] hover:text-white rounded-none opacity-0 group-hover:opacity-100 transition-all duration-200 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {/* Thin Line-Style Indicators at Bottom Center */}
      {total > 1 && (
        <div
          role="tablist"
          aria-label="Banner slide indicators"
          className="absolute bottom-2 sm:bottom-3 md:bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1.5 sm:gap-2"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Go to slide ${idx + 1}: ${slide.altText}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-[2px] w-5 sm:w-7 md:w-9 transition-colors duration-200 cursor-pointer ${
                  isActive ? 'bg-white' : 'bg-white/40 hover:bg-white/70'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
