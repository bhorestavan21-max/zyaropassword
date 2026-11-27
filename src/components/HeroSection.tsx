import { Link } from 'react-router-dom';

const HERO_VIDEO_URL =
  'https://www.image2url.com/r2/default/videos/1795569180672-f83f0b06-2cf5-4674-b9f3-7939aeb3c4cc.mp4';

/**
 * Isolated HeroSection component — easy to replace when final campaign creative arrives.
 * Pure full-brightness video with NO dark overlay, NO gradient, and NO fade.
 */
export function HeroSection() {
  return (
    <section
      aria-label="Featured Campaign"
      className="relative w-full h-[85vh] min-h-[540px] max-h-[880px] bg-black overflow-hidden"
    >
      <video
        autoPlay
        muted
        loop
        playsInline
        poster="/brand-story.jpg"
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src={HERO_VIDEO_URL} type="video/mp4" />
      </video>

      {/* Centered content with soft text-shadow for readability without any overlay */}
      <div className="relative z-10 h-full w-full px-4 sm:px-8 flex flex-col items-center justify-center text-center">
        <div className="max-w-3xl flex flex-col items-center">
          <h1
            className="font-display text-6xl sm:text-8xl md:text-9xl uppercase text-white leading-[0.9] tracking-[0.02em]"
            style={{
              textShadow: '0 2px 18px rgba(0, 0, 0, 0.45)',
              textWrap: 'balance',
            }}
          >
            BUILT FOR PERFORMANCE.
          </h1>
          <p
            className="mt-4 text-sm sm:text-base font-light text-white tracking-[0.08em]"
            style={{ textShadow: '0 1px 12px rgba(0, 0, 0, 0.5)' }}
          >
            Premium sportswear for men and women.
          </p>
          <div className="mt-7">
            <Link
              to="/shop"
              className="inline-block px-9 py-3.5 bg-white text-[#0A0A0A] text-xs font-bold uppercase tracking-[0.18em] rounded-none hover:bg-zinc-200 transition-colors"
            >
              SHOP NOW
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
