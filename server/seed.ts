import { db } from './db.ts';
import type { CategorySlug, Gender } from '../src/types/store.ts';

interface SeedProduct {
  categorySlug: CategorySlug;
  name: string;
  slug: string;
  gender: Gender;
  price: number;
  discountPrice: number | null;
  description: string;
  details: string[];
  fabricSpec: string;
  fitType: string;
  hsnCode: string;
  isNewArrival: boolean;
  isBestSeller?: boolean;
  primaryImageUrl: string | null;
  colours: Array<{ name: string; hex: string }>;
  sizes: string[];
  lowStockFirst?: boolean;
  outOfStockLast?: boolean;
}

const CATEGORIES: Array<{
  name: string;
  slug: CategorySlug;
  description: string;
  imageUrl: string;
  sortOrder: number;
}> = [
  {
    name: 'T-Shirts',
    slug: 't-shirts',
    description: 'Featherweight moisture-wicking training tees engineered for high-output movement.',
    imageUrl: '/categories/t-shirts.jpg',
    sortOrder: 1,
  },
  {
    name: 'Pants',
    slug: 'pants',
    description: 'Four-way stretch articulated woven track pants built from studio to street.',
    imageUrl: '/categories/pants.jpg',
    sortOrder: 2,
  },
  {
    name: 'Shorts',
    slug: 'shorts',
    description: 'Split-hem running and dual-layer training shorts with zero-chafe seams.',
    imageUrl: '/categories/shorts.jpg',
    sortOrder: 3,
  },
  {
    name: 'Bags',
    slug: 'bags',
    description: 'Ballistic nylon gym duffles, commuter packs, and weather-sealed carry.',
    imageUrl: '/categories/bags.jpg',
    sortOrder: 4,
  },
  {
    name: 'Compression Wear',
    slug: 'compression-wear',
    description: 'Second-skin graduated compression base layers for power and recovery.',
    imageUrl: '/categories/compression-wear.jpg',
    sortOrder: 5,
  },
];

const PRODUCTS: SeedProduct[] = [
  // ================= T-SHIRTS (6: 3 Men, 3 Women) =================
  {
    categorySlug: 't-shirts',
    name: 'ZYARO Apex Performance Tee',
    slug: 'apex-performance-tee',
    gender: 'men',
    price: 2499,
    discountPrice: 1999,
    description: 'Precision-cut technical crew tee constructed from 145 GSM micro-perforated poly-elastane for rapid sweat evaporation during peak intervals.',
    details: [
      'Laser-perforated underarm ventilation zones',
      'Bonded flatlock shoulder seams prevent pack chafe',
      '4-way mechanical stretch with anti-odor silver ion finish',
      'Dropped scalloped hem for full overhead mobility',
    ],
    fabricSpec: '88% Recycled Polyester, 12% Elastane (145 GSM)',
    fitType: 'Athletic Tailored',
    hsnCode: '6109',
    isNewArrival: true,
    primaryImageUrl: '/products/t-shirts/apex-performance-tee/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Slate Ash', hex: '#52525B' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    lowStockFirst: true,
  },
  {
    categorySlug: 't-shirts',
    name: 'ZYARO Sculpt Seamless Tee',
    slug: 'sculpt-seamless-tee',
    gender: 'women',
    price: 2299,
    discountPrice: 1899,
    description: 'Body-mapped seamless knit t-shirt in crisp chalk bone with targeted breathable rib zones and distraction-free zero-side-seam construction.',
    details: [
      'Tubular seamless torso eliminates side seam friction',
      'Mapped mesh ventilation across upper back',
      'Quick-dry hydrophobic yarn dries 40% faster than cotton',
      'Contoured athletic waist silhouette',
    ],
    fabricSpec: '74% Nylon, 20% Polyester, 6% Elastane',
    fitType: 'Contoured Fit',
    hsnCode: '6109',
    isNewArrival: true,
    primaryImageUrl: '/products/t-shirts/sculpt-seamless-tee/1.jpg',
    colours: [
      { name: 'Chalk Bone', hex: '#F4F4F0' },
      { name: 'Obsidian Black', hex: '#111111' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    lowStockFirst: true,
  },
  {
    categorySlug: 't-shirts',
    name: 'ZYARO Kinetic Mesh Training Tee',
    slug: 'kinetic-mesh-training-tee',
    gender: 'men',
    price: 2199,
    discountPrice: 1399,
    description: 'Open-grid technical jacquard training t-shirt designed for humid tempo runs and metabolic conditioning.',
    details: [
      'Micro-jacquard airflow weave across chest and spine',
      'Raglan sleeve construction for unrestricted bar work',
      'Reflective tonal back spine bar',
    ],
    fabricSpec: '100% Recycled Technical Polyester (130 GSM)',
    fitType: 'Standard Athletic',
    hsnCode: '6109',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/t-shirts/kinetic-mesh-training-tee/1.jpg',
    colours: [
      { name: 'Graphite', hex: '#27272A' },
      { name: 'Pure White', hex: '#FAFAFA' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 't-shirts',
    name: 'ZYARO Meridian Lightweight Tee',
    slug: 'meridian-lightweight-tee',
    gender: 'women',
    price: 1999,
    discountPrice: 1199,
    description: 'Ultralight 115 GSM jersey tee that drapes cleanly over sports bras with high-airflow side gussets.',
    details: [
      'Featherweight moisture-wicking jersey',
      'Split side-seam gussets for dynamic movement',
      'UPF 40+ outdoor sun protection',
    ],
    fabricSpec: '90% Polyester, 10% Spandex (115 GSM)',
    fitType: 'Relaxed Athletic',
    hsnCode: '6109',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/t-shirts/meridian-lightweight-tee/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Stone', hex: '#D4D4D8' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    categorySlug: 't-shirts',
    name: 'ZYARO Vector Heavyweight Box Tee',
    slug: 'vector-heavyweight-box-tee',
    gender: 'men',
    price: 2799,
    discountPrice: null,
    description: 'Structured 260 GSM interlock cotton-tech blend with boxy dropped shoulders built for strength training and recovery.',
    details: [
      'High-density 260 GSM cotton-nylon double knit',
      'Reinforced ribbed crew collar holds shape',
      'Dropped shoulder architecture',
    ],
    fabricSpec: '68% Combed Cotton, 27% Recycled Nylon, 5% Elastane',
    fitType: 'Boxy Oversized',
    hsnCode: '6109',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Concrete', hex: '#A1A1AA' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    lowStockFirst: true,
    outOfStockLast: true,
  },
  {
    categorySlug: 't-shirts',
    name: 'ZYARO Tempo Cropped Tech Tee',
    slug: 'tempo-cropped-tech-tee',
    gender: 'women',
    price: 2099,
    discountPrice: 1799,
    description: 'High-waistline cropped training tee built to pair cleanly with studio pants and running shorts.',
    details: [
      'Micro-modal blended soft touch interior',
      'Sweat-wicking outer face with matte finish',
      'Zero-twist collar binding',
    ],
    fabricSpec: '82% Recycled Polyester, 18% Elastane',
    fitType: 'Cropped Athletic',
    hsnCode: '6109',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Chalk Bone', hex: '#F4F4F0' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },

  // ================= PANTS (6: 3 Men, 3 Women) =================
  {
    categorySlug: 'pants',
    name: 'ZYARO Stride Woven Training Pant',
    slug: 'stride-woven-training-pant',
    gender: 'men',
    price: 4499,
    discountPrice: 3799,
    description: 'Tapered DWR-coated four-way stretch woven training pant with articulated knee darts and concealed zippered pockets.',
    details: [
      'Water-repellent C0 PFC-free woven stretch twill',
      'Articulated knee paneling for deep squats and lunges',
      'YKK concealed zip side pockets + secure card sleeve',
      'Elasticated ankle cuffs with internal drawcord waist',
    ],
    fabricSpec: '86% Recycled Nylon, 14% Elastane (190 GSM)',
    fitType: 'Tapered Athletic',
    hsnCode: '6203',
    isNewArrival: true,
    primaryImageUrl: '/products/pants/stride-woven-training-pant/1.jpg',
    colours: [
      { name: 'Deep Charcoal', hex: '#3F3F46' },
      { name: 'Obsidian Black', hex: '#111111' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    lowStockFirst: true,
  },
  {
    categorySlug: 'pants',
    name: 'ZYARO Contour Studio Track Pant',
    slug: 'contour-studio-track-pant',
    gender: 'women',
    price: 4299,
    discountPrice: 3599,
    description: 'High-waisted obsidian track pant crafted in buttery brushed interlock with a sculpted tapered ankle.',
    details: [
      'Wide compressive high-rise waistband stays locked in place',
      'Zero-bounce zippered phone pocket',
      'Tapered ankle rib cuff with minimal seam bulk',
    ],
    fabricSpec: '78% Recycled Nylon, 22% Lycra Elastane',
    fitType: 'High-Rise Tapered',
    hsnCode: '6204',
    isNewArrival: true,
    primaryImageUrl: '/products/pants/contour-studio-track-pant/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Graphite', hex: '#27272A' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    categorySlug: 'pants',
    name: 'ZYARO Transit Tech Jogger',
    slug: 'transit-tech-jogger',
    gender: 'men',
    price: 3999,
    discountPrice: 2599,
    description: 'Structured spacer-knit athletic jogger engineered for warm-ups, travel, and cool-weather track sessions.',
    details: [
      'Double-knit spacer fabric traps warmth without bulk',
      'Gusseted crotch panel for full stride range',
      'Matte-dipped internal drawcord',
    ],
    fabricSpec: '72% Polyester, 23% Modal, 5% Elastane',
    fitType: 'Slim Tapered',
    hsnCode: '6103',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/pants/transit-tech-jogger/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Ash Heather', hex: '#71717A' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 'pants',
    name: 'ZYARO Kinetic Wide-Leg Track Pant',
    slug: 'kinetic-wide-leg-track-pant',
    gender: 'women',
    price: 4199,
    discountPrice: 2699,
    description: 'Relaxed straight-drape woven track pant featuring concealed ankle snap vents for rapid layer removal.',
    details: [
      'Lightweight crisp nylon-elastane shell',
      'Ankle snap gussets clear training footwear effortlessly',
      'Deep welt hand pockets',
    ],
    fabricSpec: '89% Nylon, 11% Elastane',
    fitType: 'Relaxed Wide-Leg',
    hsnCode: '6204',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/pants/kinetic-wide-leg-track-pant/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Chalk Bone', hex: '#F4F4F0' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    categorySlug: 'pants',
    name: 'ZYARO Horizon Ripstop Warm-Up Pant',
    slug: 'horizon-ripstop-warm-up-pant',
    gender: 'men',
    price: 4699,
    discountPrice: null,
    description: 'Abrasion-resistant micro-ripstop utility pant built for outdoor track sessions and rugged cross-training.',
    details: [
      'Crosshatch ripstop weave resists turf and barbell abrasion',
      'Mesh-lined zippered thigh ventilation',
      'Adjustable shock-cord hem toggles',
    ],
    fabricSpec: '92% Polyamide Ripstop, 8% Elastane',
    fitType: 'Regular Articulated',
    hsnCode: '6203',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Slate', hex: '#3F3F46' },
      { name: 'Obsidian Black', hex: '#111111' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    outOfStockLast: true,
  },
  {
    categorySlug: 'pants',
    name: 'ZYARO Aura Sculpt Flare Pant',
    slug: 'aura-sculpt-flare-pant',
    gender: 'women',
    price: 3899,
    discountPrice: 3299,
    description: 'Sleek high-rise studio pant with subtle flared hem and matte second-skin recovery fabric.',
    details: [
      'Zero-front-seam waistband for clean silhouette',
      '4-way squat-proof opaque knit',
      'Subtle split hem flare',
    ],
    fabricSpec: '76% Nylon, 24% Elastane',
    fitType: 'Sculpted Flare',
    hsnCode: '6104',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Charcoal', hex: '#27272A' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },

  // ================= SHORTS (6: 3 Men, 3 Women) =================
  {
    categorySlug: 'shorts',
    name: 'ZYARO Velocity 5" Run Short',
    slug: 'velocity-5-inch-run-short',
    gender: 'men',
    price: 2699,
    discountPrice: 2199,
    description: 'Ultralight 5-inch split-hem running short with breathable brief liner and zero-bounce rear gel/phone tunnel.',
    details: [
      'Featherweight 88 GSM woven stretch shell',
      'Laser-cut split side hem maximizes stride length',
      'Center-back zip pocket fits standard smartphones',
      'Anti-chafe perforated inner liner',
    ],
    fabricSpec: '86% Recycled Polyester, 14% Elastane',
    fitType: '5-Inch Athletic Split',
    hsnCode: '6203',
    isNewArrival: true,
    primaryImageUrl: '/products/shorts/velocity-5-inch-run-short/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Iron Gray', hex: '#52525B' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    lowStockFirst: true,
  },
  {
    categorySlug: 'shorts',
    name: 'ZYARO Sprint Dual-Layer Short',
    slug: 'sprint-dual-layer-short',
    gender: 'women',
    price: 2599,
    discountPrice: 2099,
    description: 'High-waisted 2-in-1 running and HIIT short pairing a featherlight outer shell with a supportive anti-ride compression liner.',
    details: [
      'Compressive inner short with silicone-free stay-put hem',
      'Dual drop-in side thigh pockets on inner liner',
      'Contoured high-rise drawcord waistband',
    ],
    fabricSpec: 'Shell: 88% Poly, 12% Elastane | Liner: 75% Nylon, 25% Lycra',
    fitType: 'High-Rise 2-in-1 (4" Inseam)',
    hsnCode: '6204',
    isNewArrival: true,
    primaryImageUrl: '/products/shorts/sprint-dual-layer-short/1.jpg',
    colours: [
      { name: 'Slate Gray', hex: '#64748B' },
      { name: 'Obsidian Black', hex: '#111111' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    categorySlug: 'shorts',
    name: 'ZYARO Enduro 7" Woven Short',
    slug: 'enduro-7-inch-woven-short',
    gender: 'men',
    price: 2899,
    discountPrice: 1799,
    description: 'Durable 7-inch cross-training short with reinforced barbell-zone weave and zippered stash pocket.',
    details: [
      'Abrasion-resistant stretch nylon blend',
      'Flat-lying bonded waistband with internal cord',
      'Gusseted inseam eliminates pull during deep squats',
    ],
    fabricSpec: '90% Nylon, 10% Elastane (165 GSM)',
    fitType: '7-Inch Training',
    hsnCode: '6203',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/shorts/enduro-7-inch-woven-short/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Graphite', hex: '#27272A' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 'shorts',
    name: 'ZYARO Pulse 5" Bike Short',
    slug: 'pulse-5-inch-bike-short',
    gender: 'women',
    price: 2399,
    discountPrice: 1499,
    description: 'Second-skin 5-inch mid-thigh training short with brushed matte finish and zero outer leg seams.',
    details: [
      'High-compression interlock resists rolling',
      'Seamless outer leg for clean athletic lines',
      'Hidden rear waistband key pocket',
    ],
    fabricSpec: '78% Nylon, 22% Elastane',
    fitType: '5-Inch Compressive',
    hsnCode: '6104',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/shorts/pulse-5-inch-bike-short/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Charcoal', hex: '#3F3F46' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    categorySlug: 'shorts',
    name: 'ZYARO Interval Split Marathon Short',
    slug: 'interval-split-marathon-short',
    gender: 'men',
    price: 2499,
    discountPrice: null,
    description: 'Race-day 3-inch split short engineered at just 95 grams total weight for marathon and track intervals.',
    details: [
      'Sub-100g race construction',
      '4 internal fuel gel loops at waistband',
      'Quick-evaporating micro-mesh brief',
    ],
    fabricSpec: '85% Micro-Polyester, 15% Elastane',
    fitType: '3-Inch Race Split',
    hsnCode: '6203',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Chalk White', hex: '#F4F4F0' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 'shorts',
    name: 'ZYARO Core High-Rise Training Short',
    slug: 'core-high-rise-training-short',
    gender: 'women',
    price: 2199,
    discountPrice: null,
    description: 'Versatile 3.5-inch studio and track short with laser-perforated side panels and wide smooth waistband.',
    details: [
      'Sweat-wicking matte stretch woven',
      'Laser-cut side vents enhance cooling',
      'Built-in breathable brief',
    ],
    fabricSpec: '88% Polyester, 12% Elastane',
    fitType: '3.5-Inch Studio',
    hsnCode: '6204',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Slate', hex: '#52525B' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    outOfStockLast: true,
  },

  // ================= BAGS (6: Unisex) =================
  {
    categorySlug: 'bags',
    name: 'ZYARO Monolith 35L Gym Duffle',
    slug: 'monolith-35l-gym-duffle',
    gender: 'unisex',
    price: 5499,
    discountPrice: 4699,
    description: 'Weatherproof 1680D ballistic nylon gym duffle featuring a ventilated shoe tunnel, waterproof wet-gear pocket, and anodized aluminum hardware.',
    details: [
      '35L capacity with dedicated ventilated footwear compartment',
      '1680D ballistic nylon with TPU waterproof base',
      'Padded 16-inch laptop sleeve for gym-to-office transit',
      'Detachable ergonomic shoulder strap with metal clips',
    ],
    fabricSpec: '1680D Ballistic Nylon + YKK AquaGuard Zippers',
    fitType: '35L Carry-On',
    hsnCode: '4202',
    isNewArrival: true,
    primaryImageUrl: '/products/bags/monolith-35l-gym-duffle/1.jpg',
    colours: [
      { name: 'Matte Black', hex: '#111111' },
      { name: 'Gunmetal', hex: '#3F3F46' },
    ],
    sizes: ['One Size'],
    lowStockFirst: true,
  },
  {
    categorySlug: 'bags',
    name: 'ZYARO Vector 24L Commuter Backpack',
    slug: 'vector-24l-commuter-backpack',
    gender: 'unisex',
    price: 4999,
    discountPrice: 3499,
    description: 'Architectural 24L athletic backpack separating sweaty training kit from laptops and daily essentials.',
    details: [
      'Clamshell main opening with wet/dry separator',
      'Molded EVA airflow back panel',
      'Dual external 1L bottle sleeves',
    ],
    fabricSpec: '840D Carbonate-Coated Nylon',
    fitType: '24L Daily Pack',
    hsnCode: '4202',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/bags/vector-24l-commuter-backpack/1.jpg',
    colours: [
      { name: 'Matte Black', hex: '#111111' },
    ],
    sizes: ['One Size'],
  },
  {
    categorySlug: 'bags',
    name: 'ZYARO Sprint Hydration Waist Pack',
    slug: 'sprint-hydration-waist-pack',
    gender: 'unisex',
    price: 1799,
    discountPrice: null,
    description: 'Zero-bounce minimalist running belt with dual stretch stash pockets and weather-sealed key & phone compartment.',
    details: [
      'Non-slip elastic compression strap',
      'Fits all modern smartphones up to 6.9 inches',
      'Reflective tonal piping for dawn/dusk visibility',
    ],
    fabricSpec: 'Water-Resistant Ripstop + 3D Air Mesh',
    fitType: 'Adjustable (26"–44")',
    hsnCode: '4202',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Matte Black', hex: '#111111' },
      { name: 'Graphite', hex: '#27272A' },
    ],
    sizes: ['One Size'],
  },
  {
    categorySlug: 'bags',
    name: 'ZYARO Transit 45L Weekender Holdall',
    slug: 'transit-45l-weekender-holdall',
    gender: 'unisex',
    price: 6299,
    discountPrice: 5499,
    description: 'Oversized 45L tournament and weekend holdall with reinforced luggage pass-through and internal mesh organization.',
    details: [
      '45L cabin-compliant weekender footprint',
      'Reinforced hypalon haul handles',
      'Internal laundry isolation bag included',
    ],
    fabricSpec: '1680D Ballistic Cordura Nylon',
    fitType: '45L Expedition',
    hsnCode: '4202',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Matte Black', hex: '#111111' },
    ],
    sizes: ['One Size'],
  },
  {
    categorySlug: 'bags',
    name: 'ZYARO Metro Crossbody Utility Sling',
    slug: 'metro-crossbody-utility-sling',
    gender: 'unisex',
    price: 2499,
    discountPrice: null,
    description: 'Compact 4L crossbody sling engineered for gym floor essentials, chalk, straps, and daily transit.',
    details: [
      'Magnetic quick-release fidlock-style buckle',
      'Fleece-lined eyewear & phone pocket',
      'Water-resistant coated zipper track',
    ],
    fabricSpec: '600D Recycled Ballistic Poly',
    fitType: '4L Crossbody',
    hsnCode: '4202',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Matte Black', hex: '#111111' },
      { name: 'Slate', hex: '#52525B' },
    ],
    sizes: ['One Size'],
  },
  {
    categorySlug: 'bags',
    name: 'ZYARO Apex Shoe Compartment Tote',
    slug: 'apex-shoe-compartment-tote',
    gender: 'unisex',
    price: 3699,
    discountPrice: 3199,
    description: 'Structured 22L vertical gym tote with zip-down base shoe compartment and external yoga/recovery mat straps.',
    details: [
      'Dedicated zip-access lower footwear bay',
      'Hidden top zip closure keeps gear dry',
      'Stands upright on locker room floors',
    ],
    fabricSpec: '900D Matte Coated Polyester',
    fitType: '22L Vertical Tote',
    hsnCode: '4202',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Matte Black', hex: '#111111' },
      { name: 'Chalk Stone', hex: '#E4E4E7' },
    ],
    sizes: ['One Size'],
  },

  // ================= COMPRESSION WEAR (6: 3 Men, 3 Women) =================
  {
    categorySlug: 'compression-wear',
    name: 'ZYARO Aero Mock Compression Top',
    slug: 'aero-mock-compression-top',
    gender: 'women',
    price: 2999,
    discountPrice: 2499,
    description: 'Second-skin short-sleeve compression training top with low-profile mock collar and locked-in torso stability.',
    details: [
      'Graduated 18–22 mmHg athletic muscle support',
      'Low-profile mock neckline prevents bar friction',
      'Flatlock ergonomic seams map shoulder movement',
      'Rapid moisture dispersion keeps skin cool under heavy sets',
    ],
    fabricSpec: '76% Recycled Polyamide, 24% Elastane (210 GSM)',
    fitType: 'Second-Skin Compression',
    hsnCode: '6109',
    isNewArrival: true,
    primaryImageUrl: '/products/compression-wear/aero-mock-compression-top/1.jpg',
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Graphite', hex: '#27272A' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    lowStockFirst: true,
  },
  {
    categorySlug: 'compression-wear',
    name: 'ZYARO Core Thermal Compression Long-Sleeve',
    slug: 'core-thermal-compression-ls',
    gender: 'men',
    price: 3299,
    discountPrice: 2199,
    description: 'Engineered long-sleeve compression base layer featuring anatomical torso ribbing and zoned underarm mesh.',
    details: [
      'Targeted core and lat compression mapping',
      'Laser-knit underarm gussets release excess heat',
      'Anti-slip silicone hem gripper stays tucked during sprints',
    ],
    fabricSpec: '78% Nylon, 22% Lycra Sport',
    fitType: 'Second-Skin Compression',
    hsnCode: '6109',
    isNewArrival: false,
    isBestSeller: true,
    primaryImageUrl: '/products/compression-wear/core-thermal-compression-ls/1.jpg',
    colours: [
      { name: 'Graphite', hex: '#27272A' },
      { name: 'Obsidian Black', hex: '#111111' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 'compression-wear',
    name: 'ZYARO Pulse Compression Half-Tight',
    slug: 'pulse-compression-half-tight',
    gender: 'men',
    price: 2899,
    discountPrice: null,
    description: '9-inch quad-stabilizing compression half-tight built for track sprinters and heavy lower-body training.',
    details: [
      '230 GSM high-modulus compression knit reduces muscle oscillation',
      'Dual gel/phone thigh holster pockets',
      'Reinforced front gusset panel',
    ],
    fabricSpec: '74% Nylon, 26% Elastane',
    fitType: '9-Inch Compression Tight',
    hsnCode: '6103',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 'compression-wear',
    name: 'ZYARO Sculpt Compression Full Tight',
    slug: 'sculpt-compression-full-tight',
    gender: 'women',
    price: 3599,
    discountPrice: 2999,
    description: 'Full-length graduated compression legging with laser-cut calf ventilation and high-support core waistband.',
    details: [
      'Graduated ankle-to-hip compression aids recovery',
      '100% squat-proof matte opaque fabric',
      'Bonded no-roll high waistband',
    ],
    fabricSpec: '75% Polyamide, 25% Lycra Elastane',
    fitType: 'Full-Length Compression',
    hsnCode: '6104',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Slate', hex: '#52525B' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
  {
    categorySlug: 'compression-wear',
    name: 'ZYARO Iso Sleeveless Compression Tank',
    slug: 'iso-sleeveless-compression-tank',
    gender: 'men',
    price: 2199,
    discountPrice: null,
    description: 'Locked-in sleeveless compression singlet for indoor conditioning and layered base performance.',
    details: [
      'High-tension core wrap supports posture',
      'Full-spine vertical airflow channel',
      'Zero-chafe bonded armhole trim',
    ],
    fabricSpec: '80% Nylon, 20% Elastane',
    fitType: 'Second-Skin Tank',
    hsnCode: '6109',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Pure White', hex: '#FAFAFA' },
    ],
    sizes: ['S', 'M', 'L', 'XL'],
  },
  {
    categorySlug: 'compression-wear',
    name: 'ZYARO Kinetic Compression Long-Sleeve',
    slug: 'kinetic-compression-long-sleeve',
    gender: 'women',
    price: 3199,
    discountPrice: 2699,
    description: 'Thumbhole long-sleeve compression top engineered for cold-weather mileage and studio layering.',
    details: [
      'Integrated low-profile thumbholes lock sleeves',
      'Breathable back spine mesh knit',
      'Soft brushed inner face',
    ],
    fabricSpec: '77% Recycled Nylon, 23% Elastane',
    fitType: 'Second-Skin Long-Sleeve',
    hsnCode: '6109',
    isNewArrival: false,
    primaryImageUrl: null,
    colours: [
      { name: 'Obsidian Black', hex: '#111111' },
      { name: 'Chalk Bone', hex: '#F4F4F0' },
    ],
    sizes: ['XS', 'S', 'M', 'L'],
  },
];

export function seedDatabaseIfEmpty() {
  const existingCount = (db.prepare('SELECT COUNT(*) as cnt FROM products').get() as { cnt: number }).cnt;
  if (existingCount > 0) {
    // Ensure category images and product_images rows are populated if previously cleared
    const existingImgCount = (db.prepare('SELECT COUNT(*) as cnt FROM product_images').get() as { cnt: number }).cnt;
    if (existingImgCount === 0) {
      const updateCatImg = db.prepare('UPDATE categories SET image_url = ? WHERE slug = ?');
      for (const cat of CATEGORIES) {
        updateCatImg.run(cat.imageUrl, cat.slug);
      }

      const findProd = db.prepare('SELECT id FROM products WHERE slug = ?');
      const insertImage = db.prepare(`
        INSERT INTO product_images (product_id, url, view_label, alt_text, is_placeholder, sort_order)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      const views: Array<'Front View' | 'Back View' | 'Fabric Detail' | 'On-Model'> = [
        'Front View',
        'Back View',
        'Fabric Detail',
        'On-Model',
      ];
      for (const p of PRODUCTS) {
        const row = findProd.get(p.slug) as { id: number } | undefined;
        if (!row) continue;
        views.forEach((viewLabel, viewIdx) => {
          if (viewIdx === 0 && p.primaryImageUrl) {
            insertImage.run(
              row.id,
              p.primaryImageUrl,
              viewLabel,
              `${p.name} — ${viewLabel} (${p.gender} ${p.categorySlug})`,
              0,
              viewIdx + 1
            );
          } else {
            insertImage.run(
              row.id,
              null,
              viewLabel,
              `${p.name} — ${viewLabel} studio placeholder`,
              1,
              viewIdx + 1
            );
          }
        });
      }

      db.prepare("UPDATE order_items SET image_url = ? WHERE product_slug = 'apex-performance-tee' AND image_url IS NULL").run(
        '/products/t-shirts/apex-performance-tee/1.jpg'
      );
    }
    return;
  }

  const insertCat = db.prepare(`
    INSERT INTO categories (name, slug, description, image_url, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `);

  const categoryIdMap = new Map<CategorySlug, number>();
  for (const cat of CATEGORIES) {
    const res = insertCat.run(cat.name, cat.slug, cat.description, cat.imageUrl, cat.sortOrder);
    categoryIdMap.set(cat.slug, Number(res.lastInsertRowid));
  }

  const insertProduct = db.prepare(`
    INSERT INTO products (
      category_id, name, slug, gender, price, discount_price, description,
      details_json, fabric_spec, fit_type, hsn_code, is_new_arrival, is_best_seller, rating_avg, rating_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertVariant = db.prepare(`
    INSERT INTO variants (product_id, size, colour, colour_hex, stock, sku)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertImage = db.prepare(`
    INSERT INTO product_images (product_id, url, view_label, alt_text, is_placeholder, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const insertReview = db.prepare(`
    INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, verified_purchase)
    VALUES (?, NULL, ?, ?, ?, ?, 1)
  `);

  const sampleReviews = [
    {
      author: 'Arjun Mehta',
      rating: 5,
      title: 'Zero cling during 10K intervals',
      comment: 'Fabric stays dry even in humid morning sessions. Tailored cut sits cleanly without bunching.',
    },
    {
      author: 'Rhea Kapoor',
      rating: 5,
      title: 'Studio-grade construction',
      comment: 'Stitching and fit feel engineered rather than generic. Holds shape wash after wash.',
    },
    {
      author: 'Kabir Nair',
      rating: 4,
      title: 'Minimal look, serious performance',
      comment: 'True to size. Love the matte black finish with zero loud branding.',
    },
  ];

  const usedUrls = new Set<string>();

  PRODUCTS.forEach((p, idx) => {
    const catId = categoryIdMap.get(p.categorySlug)!;
    const ratingAvg = idx % 3 === 0 ? 4.9 : idx % 2 === 0 ? 4.8 : 4.7;
    const ratingCount = 12 + (idx % 19);

    const res = insertProduct.run(
      catId,
      p.name,
      p.slug,
      p.gender,
      p.price,
      p.discountPrice,
      p.description,
      JSON.stringify(p.details),
      p.fabricSpec,
      p.fitType,
      p.hsnCode,
      p.isNewArrival ? 1 : 0,
      p.isBestSeller ? 1 : 0,
      ratingAvg,
      ratingCount
    );
    const productId = Number(res.lastInsertRowid);

    // 4 gallery views per product: Front View, Back View, Fabric Detail, On-Model
    const views: Array<'Front View' | 'Back View' | 'Fabric Detail' | 'On-Model'> = [
      'Front View',
      'Back View',
      'Fabric Detail',
      'On-Model',
    ];

    views.forEach((viewLabel, viewIdx) => {
      if (viewIdx === 0 && p.primaryImageUrl) {
        if (usedUrls.has(p.primaryImageUrl)) {
          throw new Error(`Duplicate product image detected: ${p.primaryImageUrl}`);
        }
        usedUrls.add(p.primaryImageUrl);
        insertImage.run(
          productId,
          p.primaryImageUrl,
          viewLabel,
          `${p.name} — ${viewLabel} (${p.gender} ${p.categorySlug})`,
          0,
          viewIdx + 1
        );
      } else {
        insertImage.run(
          productId,
          null,
          viewLabel,
          `${p.name} — ${viewLabel} studio placeholder`,
          1,
          viewIdx + 1
        );
      }
    });

    // Variants (size x colour)
    p.colours.forEach((col, colIdx) => {
      p.sizes.forEach((sz, szIdx) => {
        let stock = 14 + ((idx + colIdx + szIdx) % 10);
        if (p.lowStockFirst && colIdx === 0 && szIdx === 0) {
          stock = 2; // "Only 2 left"
        }
        if (p.outOfStockLast && colIdx === 0 && szIdx === p.sizes.length - 1) {
          stock = 0; // "Out of stock"
        }
        const sku = `ZYR-${p.categorySlug.slice(0, 3).toUpperCase()}-${productId}-${col.name
          .replace(/\s+/g, '')
          .slice(0, 3)
          .toUpperCase()}-${sz.replace(/\s+/g, '')}`;
        insertVariant.run(productId, sz, col.name, col.hex, stock, sku);
      });
    });

    // Seed 2 reviews per product
    const r1 = sampleReviews[idx % sampleReviews.length];
    const r2 = sampleReviews[(idx + 1) % sampleReviews.length];
    insertReview.run(productId, r1.author, r1.rating, r1.title, r1.comment);
    insertReview.run(productId, r2.author, r2.rating, r2.title, r2.comment);
  });

  // Coupons
  const insertCoupon = db.prepare(`
    INSERT INTO coupons (code, discount_type, discount_value, min_order, max_discount, description, active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);
  insertCoupon.run('ZYARO10', 'percentage', 10, 1500, 1200, '10% off orders above ₹1,500');
  insertCoupon.run('VELOCITY500', 'flat', 500, 3500, 500, 'Flat ₹500 off orders above ₹3,500');
  insertCoupon.run('FIRST20', 'percentage', 20, 2000, 1000, '20% off (up to ₹1,000) above ₹2,000');

  // Seed one sample trackable order (ZYR-2026-1042) so Order Tracking works immediately
  const firstProduct = db.prepare('SELECT id, name, slug, hsn_code FROM products WHERE slug = ?').get('apex-performance-tee') as {
    id: number;
    name: string;
    slug: string;
    hsn_code: string;
  };
  const firstVariant = db.prepare('SELECT id, size, colour FROM variants WHERE product_id = ? LIMIT 1').get(firstProduct.id) as {
    id: number;
    size: string;
    colour: string;
  };

  const sampleOrderRes = db.prepare(`
    INSERT INTO orders (
      order_number, user_id, guest_email, customer_name, customer_phone,
      shipping_address_json, payment_method, payment_status, razorpay_order_id, razorpay_payment_id,
      coupon_code, discount_amount, subtotal, shipping_fee, gst_amount, total_amount,
      status, tracking_number, estimated_delivery, email_confirmation_sent
    ) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(
    'ZYR-2026-1042',
    'athlete@zyaro.com',
    'Rohan Verma',
    '+91 98201 44510',
    JSON.stringify({
      fullName: 'Rohan Verma',
      phone: '+91 98201 44510',
      email: 'athlete@zyaro.com',
      line1: '402 Indiranagar 100ft Road',
      line2: 'HAL 2nd Stage',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
    }),
    'razorpay',
    'paid',
    'order_demo_1042',
    'pay_demo_1042',
    'ZYARO10',
    200,
    1999,
    0,
    214,
    1799,
    'Shipped',
    'BD-ZYR-8849201',
    'Nov 28, 2026'
  );

  db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, variant_id, product_name, product_slug, hsn_code,
      size, colour, quantity, unit_price, line_total, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    Number(sampleOrderRes.lastInsertRowid),
    firstProduct.id,
    firstVariant.id,
    firstProduct.name,
    firstProduct.slug,
    firstProduct.hsn_code,
    firstVariant.size,
    firstVariant.colour,
    1,
    1999,
    1999,
    '/products/t-shirts/apex-performance-tee/1.jpg'
  );
}
