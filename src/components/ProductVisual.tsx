import { useEffect, useState } from 'react';
import { ZYARO_LOGO_URL } from './BrandLogo';
import type { CategorySlug } from '../types/store';

interface ProductVisualProps {
  url: string | null;
  alt: string;
  isPlaceholder?: boolean;
  viewLabel?: string;
  categorySlug?: CategorySlug;
  productName?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ProductVisual({
  url,
  alt,
  isPlaceholder = false,
  className = '',
  loading = 'lazy',
}: ProductVisualProps) {
  const [imgError, setImgError] = useState(false);
  const [logoSrc, setLogoSrc] = useState(ZYARO_LOGO_URL);

  useEffect(() => {
    setImgError(false);
  }, [url]);

  if (!url || isPlaceholder || imgError) {
    return (
      <div
        className={`relative w-full h-full bg-[#F4F4F5] flex flex-col items-center justify-center p-4 text-center select-none ${className}`}
        aria-label={alt}
      >
        <div className="h-9 w-9 bg-[#0A0A0A] flex items-center justify-center overflow-hidden mb-2.5 shrink-0">
          <img
            src={logoSrc}
            alt="ZYARO"
            referrerPolicy="no-referrer"
            onError={() => setLogoSrc('/zyaro-logo.png')}
            className="h-full w-full object-contain"
          />
        </div>
        <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
          IMAGE COMING SOON
        </span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`w-full h-full object-cover object-top ${className}`}
    />
  );
}
