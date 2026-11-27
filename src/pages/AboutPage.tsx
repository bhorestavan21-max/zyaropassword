import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="bg-white">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-14 sm:py-20 space-y-14">
        <div className="max-w-3xl space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-zinc-500">
            ABOUT ZYARO
          </p>
          <h1
            className="font-display text-5xl sm:text-7xl font-extrabold uppercase tracking-tight leading-[0.95] text-[#0A0A0A]"
            style={{ textWrap: 'balance' }}
          >
            ENGINEERED FOR ZERO DISTRACTION.
          </h1>
          <p className="text-base sm:text-lg text-zinc-600 leading-relaxed">
            ZYARO builds high-contrast technical sportswear stripped of loud graphics and unnecessary bulk. Every t-shirt, woven pant, split short, ballistic bag, and compression layer is pattern-tested for sweat dispersion, articulation, and durability across daily strength and track sessions.
          </p>
        </div>

        <div className="aspect-[16/9] w-full bg-[#0A0A0A] overflow-hidden">
          <img
            src="/brand-story.jpg"
            alt="ZYARO training studio"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-zinc-200 pt-10">
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase mb-2">01. Material Discipline</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Recycled high-gauge polyamides, C0 water-repellent woven twills, and 1680D ballistic nylon built to outlast thousands of training miles.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase mb-2">02. Anatomical Cut</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Dedicated men’s and women’s patterns calibrated with gusseted seams, flatlock stitching, and zero-bounce storage tunnels.
            </p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-extrabold uppercase mb-2">03. Monochrome Purity</h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Obsidian black, chalk bone, and titanium slate palettes designed to pair effortlessly across every kit in your locker.
            </p>
          </div>
        </div>

        <div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800"
          >
            Explore All Gear
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
