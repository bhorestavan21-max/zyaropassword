import { isSupabaseEnvMissing, supabase } from './supabase';
import type {
  BannerSlide,
  CartItem,
  CartStorageItem,
  Category,
  FaqItem,
  Gender,
  Product,
  ProductImage,
  ProductVariant,
  TestimonialItem,
} from '../types/store';

function requireSupabase() {
  if (isSupabaseEnvMissing || !supabase) {
    throw new Error('Supabase is not configured. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

const SIZE_ORDER: Record<string, number> = {
  XXS: 0,
  XS: 1,
  S: 2,
  M: 3,
  L: 4,
  XL: 5,
  XXL: 6,
  '2XL': 6,
  '3XL': 7,
  'ONE SIZE': 99,
};

function normalizeDetails(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return raw ? [raw] : [];
    }
  }
  return [];
}

function normalizeGender(raw: unknown): Gender {
  const g = String(raw || '').toLowerCase();
  if (g === 'men' || g === 'women' || g === 'unisex') return g;
  return 'unisex';
}

interface RawCategoryRow {
  id: string;
  name: string;
  slug: string;
  image_url?: string | null;
  size_chart?: Category['sizeChart'];
  sort_order?: number | null;
}

interface RawVariantRow {
  id: string;
  product_id: string;
  size: string;
  colour: string;
  colour_hex?: string | null;
  sku?: string | null;
  stock?: number | null;
}

interface RawImageRow {
  id: string;
  product_id: string;
  url?: string | null;
  image_url?: string | null;
  view_label?: string | null;
  alt_text?: string | null;
  is_placeholder?: boolean | null;
  sort_order?: number | null;
}

interface RawProductRow {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  gender: string;
  description?: string | null;
  details?: unknown;
  price: number | string;
  discount_price?: number | string | null;
  is_new?: boolean | null;
  is_best_seller?: boolean | null;
  is_active?: boolean | null;
  created_at?: string | null;
  category?: RawCategoryRow | RawCategoryRow[] | null;
  product_variants?: RawVariantRow[] | null;
  product_images?: RawImageRow[] | null;
}

function mapCategory(row: RawCategoryRow): Category {
  return {
    id: String(row.id),
    name: row.name,
    slug: row.slug,
    imageUrl: row.image_url?.trim() ? row.image_url.trim() : null,
    sizeChart: row.size_chart ?? null,
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapProduct(row: RawProductRow): Product {
  const categoryObj = Array.isArray(row.category) ? row.category[0] : row.category;

  const images: ProductImage[] = (row.product_images ?? [])
    .slice()
    .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
    .map((img) => {
      const resolvedUrl = (img.url ?? img.image_url ?? '')?.trim() || null;
      return {
        id: String(img.id),
        productId: String(img.product_id),
        url: resolvedUrl,
        viewLabel: img.view_label || undefined,
        altText: img.alt_text?.trim() || row.name,
        isPlaceholder: Boolean(img.is_placeholder) || !resolvedUrl,
        sortOrder: Number(img.sort_order ?? 0),
      };
    });

  const variants: ProductVariant[] = (row.product_variants ?? [])
    .slice()
    .sort((a, b) => {
      const colourCmp = a.colour.localeCompare(b.colour);
      if (colourCmp !== 0) return colourCmp;
      const aRank = SIZE_ORDER[a.size.toUpperCase()] ?? 50;
      const bRank = SIZE_ORDER[b.size.toUpperCase()] ?? 50;
      return aRank - bRank;
    })
    .map((v) => ({
      id: String(v.id),
      productId: String(v.product_id),
      size: v.size,
      colour: v.colour,
      colourHex: v.colour_hex?.trim() || '#0A0A0A',
      sku: v.sku || '',
      stock: Number(v.stock ?? 0),
    }));

  const rawDiscount = row.discount_price;
  const parsedDiscount =
    rawDiscount === null || rawDiscount === undefined || rawDiscount === ''
      ? null
      : Number(rawDiscount);

  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    categoryName: categoryObj?.name || 'Gear',
    categorySlug: categoryObj?.slug || '',
    categorySizeChart: categoryObj?.size_chart ?? null,
    name: row.name,
    slug: row.slug,
    gender: normalizeGender(row.gender),
    description: row.description || '',
    details: normalizeDetails(row.details),
    price: Number(row.price),
    discountPrice: Number.isFinite(parsedDiscount) ? parsedDiscount : null,
    isNewArrival: Boolean(row.is_new),
    isBestSeller: Boolean(row.is_best_seller),
    createdAt: row.created_at || undefined,
    images,
    variants,
  };
}

export async function fetchCategories(): Promise<Category[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .select('id, name, slug, image_url, size_chart, sort_order')
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load categories.');
  }
  return ((data ?? []) as RawCategoryRow[]).map(mapCategory);
}

export async function fetchAvailableVariantFilters(): Promise<{ sizes: string[]; colours: string[] }> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('product_variants')
    .select('size, colour, products!inner(is_active)')
    .eq('products.is_active', true);

  if (error) {
    throw new Error(error.message || 'Failed to load variant filters.');
  }

  const sizeSet = new Set<string>();
  const colourSet = new Set<string>();
  for (const row of data ?? []) {
    if (row.size) sizeSet.add(String(row.size));
    if (row.colour) colourSet.add(String(row.colour));
  }

  const sizes = Array.from(sizeSet).sort((a, b) => {
    const aRank = SIZE_ORDER[a.toUpperCase()] ?? 50;
    const bRank = SIZE_ORDER[b.toUpperCase()] ?? 50;
    return aRank !== bRank ? aRank - bRank : a.localeCompare(b);
  });
  const colours = Array.from(colourSet).sort((a, b) => a.localeCompare(b));

  return { sizes, colours };
}

export interface ProductQueryFilters {
  category?: string;
  gender?: string;
  size?: string;
  colour?: string;
  minPrice?: number | string;
  maxPrice?: number | string;
  newArrivals?: boolean;
  bestSellers?: boolean;
  onSale?: boolean;
  sort?: string;
  search?: string;
}

const PRODUCT_SELECT =
  'id, category_id, name, slug, gender, description, details, price, discount_price, is_new, is_best_seller, is_active, created_at, category:categories(id, name, slug, size_chart), product_variants(id, product_id, size, colour, colour_hex, sku, stock), product_images(*)';

export async function fetchProducts(filters: ProductQueryFilters = {}): Promise<Product[]> {
  const client = requireSupabase();
  let query = client
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_active', true)
    .order('sort_order', { referencedTable: 'product_images', ascending: true });

  if (filters.newArrivals) {
    query = query.eq('is_new', true);
  }
  if (filters.bestSellers) {
    query = query.eq('is_best_seller', true);
  }
  if (filters.onSale) {
    query = query.not('discount_price', 'is', null);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Failed to load products.');
  }

  let items = ((data ?? []) as RawProductRow[]).map(mapProduct);

  if (filters.gender && filters.gender !== 'all') {
    const g = filters.gender.toLowerCase();
    const isBagsProduct = (p: Product) =>
      p.categorySlug.toLowerCase() === 'bags' || p.categoryName.toLowerCase() === 'bags';

    if (g === 'men') {
      items = items.filter((p) => p.gender === 'men' || p.gender === 'unisex' || isBagsProduct(p));
    } else if (g === 'women') {
      items = items.filter((p) => p.gender === 'women' || p.gender === 'unisex' || isBagsProduct(p));
    } else if (g === 'unisex') {
      items = items.filter((p) => p.gender === 'unisex' || isBagsProduct(p));
    }
  }

  if (filters.category && filters.category !== 'all') {
    items = items.filter((p) => p.categorySlug === filters.category);
  }

  if (filters.onSale) {
    items = items.filter((p) => p.discountPrice !== null && p.discountPrice < p.price);
  }

  if (filters.size && filters.size !== 'all') {
    const targetSize = filters.size.toLowerCase();
    items = items.filter((p) =>
      p.variants.some((v) => v.size.toLowerCase() === targetSize && v.stock > 0)
    );
  }

  if (filters.colour && filters.colour !== 'all') {
    const targetColour = filters.colour.toLowerCase();
    items = items.filter((p) =>
      p.variants.some((v) => v.colour.toLowerCase() === targetColour)
    );
  }

  const minPrice = filters.minPrice !== undefined && filters.minPrice !== '' ? Number(filters.minPrice) : null;
  const maxPrice = filters.maxPrice !== undefined && filters.maxPrice !== '' ? Number(filters.maxPrice) : null;

  if (minPrice !== null && Number.isFinite(minPrice)) {
    items = items.filter((p) => (p.discountPrice ?? p.price) >= minPrice);
  }
  if (maxPrice !== null && Number.isFinite(maxPrice)) {
    items = items.filter((p) => (p.discountPrice ?? p.price) <= maxPrice);
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.details.some((d) => d.toLowerCase().includes(q))
    );
  }

  const sort = filters.sort || 'newest';
  if (sort === 'price_asc') {
    items.sort((a, b) => (a.discountPrice ?? a.price) - (b.discountPrice ?? b.price));
  } else if (sort === 'price_desc') {
    items.sort((a, b) => (b.discountPrice ?? b.price) - (a.discountPrice ?? a.price));
  } else if (sort === 'best_sellers') {
    items.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
  } else {
    items.sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });
  }

  return items;
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('slug', slug)
    .eq('is_active', true)
    .order('sort_order', { referencedTable: 'product_images', ascending: true })
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Failed to load product.');
  }
  if (!data) return null;
  return mapProduct(data as RawProductRow);
}

export async function fetchProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return [];
  const client = requireSupabase();
  const { data, error } = await client
    .from('products')
    .select(PRODUCT_SELECT)
    .in('id', ids)
    .eq('is_active', true)
    .order('sort_order', { referencedTable: 'product_images', ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load saved products.');
  }
  const mapped = ((data ?? []) as RawProductRow[]).map(mapProduct);
  const byId = new Map(mapped.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
}

export async function fetchHomeBanners(): Promise<BannerSlide[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('banners')
    .select('id, image_url, mobile_image_url, alt_text, button_text, button_link, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load banners.');
  }

  return (data ?? []).map((b) => ({
    id: String(b.id),
    imageUrl: (b.image_url || '').trim(),
    mobileImageUrl: b.mobile_image_url ? String(b.mobile_image_url).trim() : null,
    altText: b.alt_text || 'ZYARO Collection',
    buttonText: b.button_text || 'EXPLORE NOW',
    buttonLink: b.button_link || '/shop',
    sortOrder: Number(b.sort_order ?? 0),
  }));
}

export async function fetchTestimonials(): Promise<TestimonialItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('testimonials')
    .select('id, name, city, rating, review, is_active')
    .eq('is_active', true);

  if (error) {
    throw new Error(error.message || 'Failed to load testimonials.');
  }

  return (data ?? []).map((t) => ({
    id: String(t.id),
    name: t.name,
    city: t.city,
    rating: Math.max(1, Math.min(5, Number(t.rating ?? 5))),
    review: t.review,
  }));
}

export async function fetchFaqs(): Promise<FaqItem[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('faqs')
    .select('id, question, answer, sort_order, is_active')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Failed to load FAQs.');
  }

  return (data ?? []).map((f) => ({
    id: String(f.id),
    question: f.question,
    answer: f.answer,
    sortOrder: Number(f.sort_order ?? 0),
  }));
}

interface RawCartVariantRow {
  id: string;
  product_id: string;
  size: string;
  colour: string;
  colour_hex?: string | null;
  sku?: string | null;
  stock?: number | null;
  products: RawProductRow | RawProductRow[];
}

export interface CartValidationResult {
  validEntries: CartStorageItem[];
  hydratedItems: CartItem[];
  removedAny: boolean;
  updatedAny: boolean;
}

export async function validateCartEntries(
  entries: CartStorageItem[]
): Promise<CartValidationResult> {
  if (entries.length === 0) {
    return {
      validEntries: [],
      hydratedItems: [],
      removedAny: false,
      updatedAny: false,
    };
  }

  const client = requireSupabase();
  const variantIds = Array.from(new Set(entries.map((e) => e.variant_id)));

  const { data, error } = await client
    .from('product_variants')
    .select(
      'id, product_id, size, colour, colour_hex, sku, stock, products!inner(id, category_id, name, slug, gender, price, discount_price, is_active, category:categories(id, name, slug), product_images(*))'
    )
    .in('id', variantIds)
    .eq('products.is_active', true);

  if (error) {
    throw new Error(error.message || 'Failed to validate cart items.');
  }

  const byVariantId = new Map<string, RawCartVariantRow>();
  for (const row of (data ?? []) as unknown as RawCartVariantRow[]) {
    byVariantId.set(String(row.id), row);
  }

  const validEntries: CartStorageItem[] = [];
  const hydratedItems: CartItem[] = [];
  let removedAny = false;
  let updatedAny = false;

  for (const entry of entries) {
    const row = byVariantId.get(entry.variant_id);
    if (!row) {
      removedAny = true;
      continue;
    }

    const stock = Number(row.stock ?? 0);
    if (!Number.isFinite(stock) || stock <= 0) {
      removedAny = true;
      continue;
    }

    const prod = Array.isArray(row.products) ? row.products[0] : row.products;
    if (!prod) {
      removedAny = true;
      continue;
    }

    const requestedQty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
    const clampedQty = Math.min(stock, requestedQty);
    if (clampedQty !== entry.quantity) {
      updatedAny = true;
    }

    const catObj = Array.isArray(prod.category) ? prod.category[0] : prod.category;
    const sortedImages = (prod.product_images ?? [])
      .slice()
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
    const primaryImg = sortedImages[0];
    const resolvedUrl = (primaryImg?.url ?? primaryImg?.image_url ?? '')?.trim() || null;

    const price = Number(prod.price);
    const rawDiscount = prod.discount_price;
    const parsedDiscount =
      rawDiscount === null || rawDiscount === undefined || rawDiscount === ''
        ? null
        : Number(rawDiscount);
    const hasDiscount =
      parsedDiscount !== null && Number.isFinite(parsedDiscount) && parsedDiscount < price;
    const unitPrice = hasDiscount ? parsedDiscount! : price;

    validEntries.push({
      variant_id: String(row.id),
      quantity: clampedQty,
    });

    hydratedItems.push({
      productId: String(prod.id),
      variantId: String(row.id),
      slug: prod.slug,
      name: prod.name,
      categoryName: catObj?.name || 'Gear',
      gender: normalizeGender(prod.gender),
      size: row.size,
      colour: row.colour,
      colourHex: row.colour_hex?.trim() || '#0A0A0A',
      unitPrice,
      originalPrice: price,
      quantity: clampedQty,
      maxStock: stock,
      imageUrl: resolvedUrl,
      isPlaceholder: !resolvedUrl || Boolean(primaryImg?.is_placeholder),
      hsnCode: '6109',
    });
  }

  return {
    validEntries,
    hydratedItems,
    removedAny,
    updatedAny,
  };
}

