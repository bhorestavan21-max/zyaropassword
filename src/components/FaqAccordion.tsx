import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import type { FaqItem } from '../types/store';

export function FaqAccordion({
  items,
  loading = false,
  error = null,
  onRetry,
}: {
  items: FaqItem[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  if (!loading && !error && items.length === 0) return null;

  return (
    <section aria-labelledby="faq-heading" className="bg-white pb-20 sm:pb-24 pt-4">
      <div className="max-w-[800px] mx-auto px-4 sm:px-8">
        <h2
          id="faq-heading"
          className="font-display text-4xl sm:text-5xl uppercase tracking-tight text-[#0A0A0A] text-center mb-10"
        >
          FREQUENTLY ASKED QUESTIONS
        </h2>

        {loading ? (
          <div className="border-y border-zinc-200 divide-y divide-zinc-200">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="py-5 flex items-center justify-between gap-4">
                <div className="h-3.5 w-3/4 bg-zinc-200 animate-pulse" />
                <div className="h-4 w-4 bg-zinc-200 animate-pulse shrink-0" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-8 border border-zinc-200 bg-[#F4F4F5]">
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
          <div className="border-y border-zinc-200 divide-y divide-zinc-200">
            {items.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    aria-expanded={isOpen}
                    className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                  >
                    <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#0A0A0A]">
                      {item.question}
                    </span>
                    <span className="shrink-0 text-[#0A0A0A]">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="pb-5 text-sm text-zinc-600 leading-relaxed pr-8">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
