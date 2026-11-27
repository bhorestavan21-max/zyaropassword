import { useState } from 'react';

export const ZYARO_LOGO_URL = 'https://i.postimg.cc/zBDxjCwv/image.png';

export function BrandLogo({
  size = 'md',
  showWordmark = true,
  inverted = false,
}: {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  inverted?: boolean;
}) {
  const [src, setSrc] = useState(ZYARO_LOGO_URL);
  const dim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-8 w-8';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span className={`${dim} bg-[#0A0A0A] flex items-center justify-center overflow-hidden shrink-0`}>
        <img
          src={src}
          alt="ZYARO Logo"
          referrerPolicy="no-referrer"
          onError={() => setSrc('/zyaro-logo.png')}
          className="h-full w-full object-contain"
        />
      </span>
      {showWordmark && (
        <span
          className={`font-display text-2xl font-extrabold tracking-[0.14em] uppercase leading-none ${
            inverted ? 'text-white' : 'text-[#0A0A0A]'
          }`}
        >
          ZYARO
        </span>
      )}
    </span>
  );
}

export function BrandLoadingState({ label = 'LOADING ZYARO' }: { label?: string }) {
  const [src, setSrc] = useState(ZYARO_LOGO_URL);

  return (
    <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-4 bg-white">
      <div className="h-14 w-14 bg-[#0A0A0A] p-2 flex items-center justify-center animate-pulse">
        <img
          src={src}
          alt="ZYARO Loading"
          referrerPolicy="no-referrer"
          onError={() => setSrc('/zyaro-logo.png')}
          className="h-full w-full object-contain"
        />
      </div>
      <span className="text-xs font-semibold uppercase tracking-[0.22em] text-zinc-500">
        {label}
      </span>
    </div>
  );
}
