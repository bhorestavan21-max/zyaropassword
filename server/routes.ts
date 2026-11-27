import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { db } from './db.ts';
import type {
  Category,
  Order,
  OrderItem,
  Product,
  ProductImage,
  ProductVariant,
  Review,
  ShippingAddress,
  User,
} from '../src/types/store.ts';

const router = express.Router();
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getServerSupabaseClient(): { client: SupabaseClient; hasServiceRole: boolean } | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const key = serviceKey || anonKey;
  if (!url || !key) return null;
  return {
    client: createClient(url, key, { auth: { persistSession: false } }),
    hasServiceRole: Boolean(serviceKey),
  };
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface AuthRequest extends Request {
  user?: User;
}

function signReceiptToken(orderNumber: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(orderNumber).digest('hex');
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Please sign in to continue.' });
  }
  next();
}

function hydrateProducts(productRows: any[]): Product[] {
  if (productRows.length === 0) return [];
  const ids = productRows.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');

  const variantRows = db
    .prepare(`SELECT * FROM variants WHERE product_id IN (${placeholders}) ORDER BY id ASC`)
    .all(...ids) as any[];
  const imageRows = db
    .prepare(`SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`)
    .all(...ids) as any[];

  const variantsByProduct = new Map<number, ProductVariant[]>();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
      id: v.id,
      productId: v.product_id,
      size: v.size,
      colour: v.colour,
      colourHex: v.colour_hex,
      stock: v.stock,
      sku: v.sku,
    });
    variantsByProduct.set(v.product_id, list);
  }

  const imagesByProduct = new Map<number, ProductImage[]>();
  for (const img of imageRows) {
    const list = imagesByProduct.get(img.product_id) ?? [];
    list.push({
      id: img.id,
      productId: img.product_id,
      url: img.url,
      viewLabel: img.view_label,
      altText: img.alt_text,
      isPlaceholder: Boolean(img.is_placeholder),
      sortOrder: img.sort_order,
    });
    imagesByProduct.set(img.product_id, list);
  }

  return productRows.map((row) => ({
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name,
    categorySlug: row.category_slug,
    name: row.name,
    slug: row.slug,
    gender: row.gender,
    price: row.price,
    discountPrice: row.discount_price,
    description: row.description,
    details: JSON.parse(row.details_json),
    fabricSpec: row.fabric_spec,
    fitType: row.fit_type,
    hsnCode: row.hsn_code,
    isNewArrival: Boolean(row.is_new_arrival),
    isBestSeller: Boolean(row.is_best_seller),
    ratingAvg: row.rating_avg,
    ratingCount: row.rating_count,
    images: imagesByProduct.get(row.id) ?? [],
    variants: variantsByProduct.get(row.id) ?? [],
  }));
}

function hydrateOrder(row: any): Order {
  const items = db
    .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC')
    .all(row.id) as any[];

  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    guestEmail: row.guest_email,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    shippingAddress: JSON.parse(row.shipping_address_json) as ShippingAddress,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    razorpayOrderId: row.razorpay_order_id,
    razorpayPaymentId: row.razorpay_payment_id,
    couponCode: row.coupon_code,
    discountAmount: row.discount_amount,
    subtotal: row.subtotal,
    shippingFee: row.shipping_fee,
    gstAmount: row.gst_amount,
    totalAmount: row.total_amount,
    status: row.status,
    trackingNumber: row.tracking_number,
    estimatedDelivery: row.estimated_delivery,
    emailConfirmationSent: Boolean(row.email_confirmation_sent),
    createdAt: row.created_at,
    items: items.map(
      (i): OrderItem => ({
        id: i.id,
        orderId: i.order_id,
        productId: i.product_id,
        variantId: i.variant_id,
        productName: i.product_name,
        productSlug: i.product_slug,
        hsnCode: i.hsn_code,
        size: i.size,
        colour: i.colour,
        quantity: i.quantity,
        unitPrice: i.unit_price,
        lineTotal: i.line_total,
        imageUrl: i.image_url,
      })
    ),
  };
}

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'ZYARO' });
});

// Categories
router.get('/categories', (_req, res) => {
  const rows = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all() as any[];
  const categories: Category[] = rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    description: r.description,
    imageUrl: r.image_url,
    sortOrder: r.sort_order,
  }));
  res.json(categories);
});

// Products list + filtering
router.get('/products', (req, res) => {
  const {
    category,
    gender,
    size,
    colour,
    minPrice,
    maxPrice,
    search,
    sort,
    newArrivals,
    bestSellers,
    onSale,
  } = req.query as Record<string, string | undefined>;

  const whereClauses: string[] = [];
  const params: Array<string | number> = [];

  if (category && category !== 'all') {
    whereClauses.push('c.slug = ?');
    params.push(category);
  }

  if (gender && (gender === 'men' || gender === 'women')) {
    whereClauses.push('(p.gender = ? OR p.gender = ?)');
    params.push(gender, 'unisex');
  } else if (gender === 'unisex') {
    whereClauses.push('p.gender = ?');
    params.push('unisex');
  }

  if (newArrivals === 'true') {
    whereClauses.push('p.is_new_arrival = 1');
  }

  if (bestSellers === 'true') {
    whereClauses.push('p.is_best_seller = 1');
  }

  if (onSale === 'true') {
    whereClauses.push('p.discount_price IS NOT NULL AND p.discount_price < p.price');
  }

  if (minPrice && !Number.isNaN(Number(minPrice))) {
    whereClauses.push('COALESCE(p.discount_price, p.price) >= ?');
    params.push(Number(minPrice));
  }

  if (maxPrice && !Number.isNaN(Number(maxPrice))) {
    whereClauses.push('COALESCE(p.discount_price, p.price) <= ?');
    params.push(Number(maxPrice));
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    whereClauses.push('(p.name LIKE ? OR p.description LIKE ? OR c.name LIKE ?)');
    params.push(q, q, q);
  }

  if (size && size !== 'all') {
    whereClauses.push(
      'EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND v.size = ? AND v.stock > 0)'
    );
    params.push(size);
  }

  if (colour && colour !== 'all') {
    whereClauses.push(
      'EXISTS (SELECT 1 FROM variants v WHERE v.product_id = p.id AND LOWER(v.colour) LIKE ?)'
    );
    params.push(`%${colour.toLowerCase()}%`);
  }

  let orderBy = 'p.is_new_arrival DESC, p.id ASC';
  if (sort === 'price_asc') {
    orderBy = 'COALESCE(p.discount_price, p.price) ASC';
  } else if (sort === 'price_desc') {
    orderBy = 'COALESCE(p.discount_price, p.price) DESC';
  } else if (sort === 'rating') {
    orderBy = 'p.rating_avg DESC, p.rating_count DESC';
  } else if (sort === 'newest') {
    orderBy = 'p.is_new_arrival DESC, p.id DESC';
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const rows = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ${whereSql}
       ORDER BY ${orderBy}`
    )
    .all(...params);

  res.json(hydrateProducts(rows));
});

// Single product detail + reviews
router.get('/products/:slug', (req, res) => {
  const row = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ?`
    )
    .get(req.params.slug);

  if (!row) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const [product] = hydrateProducts([row]);
  const reviewRows = db
    .prepare('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC')
    .all(product.id) as any[];

  const reviews: Review[] = reviewRows.map((r) => ({
    id: r.id,
    productId: r.product_id,
    userId: r.user_id,
    authorName: r.author_name,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    verifiedPurchase: Boolean(r.verified_purchase),
    createdAt: r.created_at,
  }));

  res.json({ product, reviews });
});

// Submit review
router.post('/products/:slug/reviews', (req: AuthRequest, res) => {
  const { authorName, rating, title, comment } = req.body as {
    authorName?: string;
    rating?: number;
    title?: string;
    comment?: string;
  };

  const product = db.prepare('SELECT id FROM products WHERE slug = ?').get(req.params.slug) as
    | { id: number }
    | undefined;
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const numRating = Number(rating);
  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  }

  const finalName = (req.user?.name || authorName || '').trim();
  const finalTitle = (title || '').trim();
  const finalComment = (comment || '').trim();

  if (!finalName || !finalTitle || !finalComment) {
    return res.status(400).json({ error: 'Name, review title, and comment are required.' });
  }

  const insertRes = db
    .prepare(
      `INSERT INTO reviews (product_id, user_id, author_name, rating, title, comment, verified_purchase)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(product.id, req.user?.id ?? null, finalName, numRating, finalTitle, finalComment, req.user ? 1 : 0);

  const stats = db
    .prepare('SELECT AVG(rating) as avg_rating, COUNT(*) as cnt FROM reviews WHERE product_id = ?')
    .get(product.id) as { avg_rating: number; cnt: number };

  db.prepare('UPDATE products SET rating_avg = ?, rating_count = ? WHERE id = ?').run(
    Math.round(stats.avg_rating * 10) / 10,
    stats.cnt,
    product.id
  );

  const created = db.prepare('SELECT * FROM reviews WHERE id = ?').get(Number(insertRes.lastInsertRowid)) as any;

  res.status(201).json({
    id: created.id,
    productId: created.product_id,
    userId: created.user_id,
    authorName: created.author_name,
    rating: created.rating,
    title: created.title,
    comment: created.comment,
    verifiedPurchase: Boolean(created.verified_purchase),
    createdAt: created.created_at,
  });
});

// Pincode delivery check
router.get('/pincode/:code', (req, res) => {
  const code = (req.params.code || '').trim();
  if (!/^\d{6}$/.test(code)) {
    return res.status(400).json({ error: 'Enter a valid 6-digit Indian pincode.' });
  }

  const firstDigit = code[0];
  const metroPrefixes = ['110', '400', '560', '500', '600', '700', '411', '380'];
  const isMetro = metroPrefixes.some((p) => code.startsWith(p));
  const serviceable = firstDigit !== '0' && firstDigit !== '9';

  if (!serviceable) {
    return res.json({
      pincode: code,
      serviceable: false,
      codAvailable: false,
      estimatedDays: null,
      message: 'Delivery currently unavailable for this remote pincode.',
    });
  }

  const days = isMetro ? '2–3 business days' : '4–6 business days';
  res.json({
    pincode: code,
    serviceable: true,
    codAvailable: true,
    estimatedDays: days,
    message: `Express delivery available in ${days}. Cash on Delivery & UPI supported.`,
  });
});

// Validate coupon
router.post('/coupons/validate', (req, res) => {
  const { code, subtotal } = req.body as { code?: string; subtotal?: number };
  const cleanCode = (code || '').trim().toUpperCase();
  const amount = Number(subtotal || 0);

  if (!cleanCode) {
    return res.status(400).json({ error: 'Enter a coupon code.' });
  }

  const coupon = db
    .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1')
    .get(cleanCode) as any;

  if (!coupon) {
    return res.status(404).json({ error: 'Invalid or expired coupon code.' });
  }

  if (amount < coupon.min_order) {
    return res.status(400).json({
      error: `Minimum order of ₹${coupon.min_order.toLocaleString('en-IN')} required for ${coupon.code}.`,
    });
  }

  let discount =
    coupon.discount_type === 'percentage'
      ? Math.round((amount * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount && discount > coupon.max_discount) {
    discount = coupon.max_discount;
  }

  res.json({
    code: coupon.code,
    description: coupon.description,
    discountAmount: discount,
  });
});

// Addresses
router.get('/addresses', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC')
    .all(req.user!.id) as any[];
  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      fullName: r.full_name,
      phone: r.phone,
      line1: r.line1,
      line2: r.line2,
      city: r.city,
      state: r.state,
      pincode: r.pincode,
      isDefault: Boolean(r.is_default),
    }))
  );
});

router.post('/addresses', requireAuth, (req: AuthRequest, res) => {
  const { fullName, phone, line1, line2, city, state, pincode, isDefault } = req.body as {
    fullName?: string;
    phone?: string;
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    isDefault?: boolean;
  };

  if (!fullName?.trim() || !phone?.trim() || !line1?.trim() || !city?.trim() || !state?.trim() || !pincode?.trim()) {
    return res.status(400).json({ error: 'All required address fields must be filled.' });
  }

  if (isDefault) {
    db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(req.user!.id);
  }

  const insertRes = db
    .prepare(
      `INSERT INTO addresses (user_id, full_name, phone, line1, line2, city, state, pincode, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      fullName.trim(),
      phone.trim(),
      line1.trim(),
      line2?.trim() || null,
      city.trim(),
      state.trim(),
      pincode.trim(),
      isDefault ? 1 : 0
    );

  const created = db.prepare('SELECT * FROM addresses WHERE id = ?').get(Number(insertRes.lastInsertRowid)) as any;
  res.status(201).json({
    id: created.id,
    userId: created.user_id,
    fullName: created.full_name,
    phone: created.phone,
    line1: created.line1,
    line2: created.line2,
    city: created.city,
    state: created.state,
    pincode: created.pincode,
    isDefault: Boolean(created.is_default),
  });
});

router.delete('/addresses/:id', requireAuth, (req: AuthRequest, res) => {
  const addressId = Number(req.params.id);
  db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(addressId, req.user!.id);
  res.json({ ok: true });
});

// Wishlist (authenticated DB sync)
router.get('/wishlist', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare('SELECT product_id FROM wishlist WHERE user_id = ? ORDER BY id DESC')
    .all(req.user!.id) as Array<{ product_id: number }>;
  res.json({ productIds: rows.map((r) => r.product_id) });
});

router.post('/wishlist/toggle', requireAuth, (req: AuthRequest, res) => {
  const productId = Number(req.body.productId);
  if (!Number.isInteger(productId)) {
    return res.status(400).json({ error: 'Invalid product ID.' });
  }
  const existing = db
    .prepare('SELECT id FROM wishlist WHERE user_id = ? AND product_id = ?')
    .get(req.user!.id, productId);
  if (existing) {
    db.prepare('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?').run(req.user!.id, productId);
    return res.json({ saved: false });
  } else {
    db.prepare('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)').run(req.user!.id, productId);
    return res.json({ saved: true });
  }
});

// Razorpay order creation
interface CheckoutInputItem {
  variant_id?: string;
  variantId?: string | number;
  quantity: number;
}

interface ResolvedCheckoutItem {
  productId: string;
  variantId: string;
  productName: string;
  productSlug: string;
  hsnCode: string;
  size: string;
  colour: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl: string | null;
  currentStock: number;
}

async function resolveCheckoutItems(items: CheckoutInputItem[]): Promise<
  | { ok: true; resolvedItems: ResolvedCheckoutItem[]; subtotal: number; supabaseInfo: { client: SupabaseClient; hasServiceRole: boolean } | null }
  | { ok: false; status: number; code: string; error: string }
> {
  const supabaseInfo = getServerSupabaseClient();
  const normalized = items.map((item) => ({
    variantId: String(item.variant_id ?? item.variantId ?? '').trim(),
    quantity: Math.floor(Number(item.quantity)),
  }));

  for (const item of normalized) {
    if (!UUID_REGEX.test(item.variantId)) {
      return {
        ok: false,
        status: 409,
        code: 'CART_UPDATED',
        error: 'Some items were updated. Please add them again.',
      };
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_QUANTITY',
        error: 'Invalid item quantity.',
      };
    }
  }

  if (!supabaseInfo) {
    return {
      ok: false,
      status: 503,
      code: 'CATALOG_UNAVAILABLE',
      error: 'Catalog service is unavailable right now.',
    };
  }

  const variantIds = Array.from(new Set(normalized.map((i) => i.variantId)));
  const { data, error } = await supabaseInfo.client
    .from('product_variants')
    .select(
      'id, product_id, size, colour, stock, products!inner(id, name, slug, price, discount_price, is_active, product_images(*))'
    )
    .in('id', variantIds)
    .eq('products.is_active', true);

  if (error) {
    return {
      ok: false,
      status: 502,
      code: 'CATALOG_ERROR',
      error: 'Unable to verify items right now. Please try again.',
    };
  }

  const byVariantId = new Map<string, any>();
  for (const row of data ?? []) {
    byVariantId.set(String(row.id), row);
  }

  const resolvedItems: ResolvedCheckoutItem[] = [];
  let subtotal = 0;

  for (const item of normalized) {
    const row = byVariantId.get(item.variantId);
    const stock = Number(row?.stock ?? 0);
    const prod = Array.isArray(row?.products) ? row.products[0] : row?.products;

    if (!row || !prod || stock <= 0 || stock < item.quantity) {
      return {
        ok: false,
        status: 409,
        code: 'CART_UPDATED',
        error: 'Some items were updated. Please add them again.',
      };
    }

    const price = Number(prod.price);
    const rawDiscount = prod.discount_price;
    const parsedDiscount =
      rawDiscount === null || rawDiscount === undefined || rawDiscount === ''
        ? null
        : Number(rawDiscount);
    const hasDiscount =
      parsedDiscount !== null && Number.isFinite(parsedDiscount) && parsedDiscount < price;
    const unitPrice = hasDiscount ? parsedDiscount! : price;
    const lineTotal = unitPrice * item.quantity;
    subtotal += lineTotal;

    const sortedImages = ((prod.product_images ?? []) as any[])
      .slice()
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
    const firstImg = sortedImages[0];
    const imageUrl = (firstImg?.url ?? firstImg?.image_url ?? '')?.trim() || null;

    resolvedItems.push({
      productId: String(prod.id),
      variantId: String(row.id),
      productName: String(prod.name),
      productSlug: String(prod.slug),
      hsnCode: '6109',
      size: String(row.size),
      colour: String(row.colour),
      quantity: item.quantity,
      unitPrice,
      lineTotal,
      imageUrl,
      currentStock: stock,
    });
  }

  return { ok: true, resolvedItems, subtotal, supabaseInfo };
}

router.post('/payments/razorpay/create-order', async (req, res) => {
  const { items, couponCode } = req.body as {
    items: CheckoutInputItem[];
    couponCode?: string;
  };

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty.' });
  }

  const resolved = await resolveCheckoutItems(items);
  if (resolved.ok === false) {
    return res.status(resolved.status).json({ code: resolved.code, error: resolved.error });
  }
  const { subtotal } = resolved;

  let discountAmount = 0;
  if (couponCode) {
    const coupon = db
      .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1')
      .get(couponCode.trim().toUpperCase()) as any;
    if (coupon && subtotal >= coupon.min_order) {
      discountAmount =
        coupon.discount_type === 'percentage'
          ? Math.round((subtotal * coupon.discount_value) / 100)
          : coupon.discount_value;
      if (coupon.max_discount && discountAmount > coupon.max_discount) {
        discountAmount = coupon.max_discount;
      }
    }
  }

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= 999 || afterDiscount === 0 ? 0 : 149;
  const totalAmount = afterDiscount + shippingFee;
  const amountPaise = totalAmount * 100;

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (keyId && keySecret) {
    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt: `zyr_${Date.now()}`,
        }),
      });
      if (!rzpRes.ok) {
        return res.status(502).json({ error: 'Failed to initialize Razorpay payment order.' });
      }
      const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };
      return res.json({
        mode: 'live',
        keyId,
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        totalAmount,
      });
    } catch {
      return res.status(502).json({ error: 'Payment gateway unreachable. Please try Cash on Delivery.' });
    }
  }

  // Test Checkout mode when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are not configured
  const mockOrderId = `order_zyr_${crypto.randomBytes(6).toString('hex')}`;
  res.json({
    mode: 'test',
    keyId: null,
    razorpayOrderId: mockOrderId,
    amount: amountPaise,
    currency: 'INR',
    totalAmount,
  });
});

// Create final order (Razorpay verified or COD)
router.post('/orders', async (req: AuthRequest, res) => {
  const {
    items,
    shippingAddress,
    paymentMethod,
    couponCode,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  } = req.body as {
    items: CheckoutInputItem[];
    shippingAddress: ShippingAddress;
    paymentMethod: 'razorpay' | 'cod';
    couponCode?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
  };

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  if (
    !shippingAddress?.fullName?.trim() ||
    !shippingAddress?.email?.trim() ||
    !shippingAddress?.phone?.trim() ||
    !shippingAddress?.line1?.trim() ||
    !shippingAddress?.city?.trim() ||
    !shippingAddress?.state?.trim() ||
    !/^\d{6}$/.test(shippingAddress?.pincode?.trim() || '')
  ) {
    return res.status(400).json({ error: 'Please complete all required delivery details including a 6-digit pincode.' });
  }

  if (paymentMethod !== 'razorpay' && paymentMethod !== 'cod') {
    return res.status(400).json({ error: 'Invalid payment method.' });
  }

  // Verify live Razorpay signature when live keys are configured
  if (paymentMethod === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return res.status(400).json({ error: 'Missing Razorpay verification parameters.' });
    }
    const expectedSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    if (expectedSig !== razorpaySignature) {
      return res.status(400).json({ error: 'Payment signature verification failed.' });
    }
  }

  const resolved = await resolveCheckoutItems(items);
  if (resolved.ok === false) {
    return res.status(resolved.status).json({ code: resolved.code, error: resolved.error });
  }
  const { resolvedItems, subtotal, supabaseInfo } = resolved;

  try {
    db.exec('BEGIN');

    let discountAmount = 0;
    let validCouponCode: string | null = null;
    if (couponCode) {
      const coupon = db
        .prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1')
        .get(couponCode.trim().toUpperCase()) as any;
      if (coupon && subtotal >= coupon.min_order) {
        validCouponCode = coupon.code;
        discountAmount =
          coupon.discount_type === 'percentage'
            ? Math.round((subtotal * coupon.discount_value) / 100)
            : coupon.discount_value;
        if (coupon.max_discount && discountAmount > coupon.max_discount) {
          discountAmount = coupon.max_discount;
        }
      }
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const shippingFee = afterDiscount >= 999 || afterDiscount === 0 ? 0 : 149;
    const totalAmount = afterDiscount + shippingFee;
    // 12% GST included in apparel retail price
    const gstAmount = Math.round((afterDiscount * 12) / 112);

    const orderNumber = `ZYR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const trackingNumber = `BD-ZYR-${Math.floor(1000000 + Math.random() * 8999999)}`;
    const estDate = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const insertOrder = db
      .prepare(
        `INSERT INTO orders (
          order_number, user_id, guest_email, customer_name, customer_phone,
          shipping_address_json, payment_method, payment_status, razorpay_order_id, razorpay_payment_id,
          coupon_code, discount_amount, subtotal, shipping_fee, gst_amount, total_amount,
          status, tracking_number, estimated_delivery, email_confirmation_sent
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?, ?, 1)`
      )
      .run(
        orderNumber,
        req.user?.id ?? null,
        shippingAddress.email.trim().toLowerCase(),
        shippingAddress.fullName.trim(),
        shippingAddress.phone.trim(),
        JSON.stringify(shippingAddress),
        paymentMethod,
        paymentMethod === 'razorpay' ? 'paid' : 'pending',
        razorpayOrderId || null,
        razorpayPaymentId || null,
        validCouponCode,
        discountAmount,
        subtotal,
        shippingFee,
        gstAmount,
        totalAmount,
        trackingNumber,
        estDate
      );

    const orderId = Number(insertOrder.lastInsertRowid);
    const insertItem = db.prepare(
      `INSERT INTO order_items (
        order_id, product_id, variant_id, product_name, product_slug, hsn_code,
        size, colour, quantity, unit_price, line_total, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    for (const ri of resolvedItems) {
      insertItem.run(
        orderId,
        ri.productId,
        ri.variantId,
        ri.productName,
        ri.productSlug,
        ri.hsnCode,
        ri.size,
        ri.colour,
        ri.quantity,
        ri.unitPrice,
        ri.lineTotal,
        ri.imageUrl
      );
    }

    db.exec('COMMIT');

    if (supabaseInfo?.hasServiceRole) {
      for (const ri of resolvedItems) {
        await supabaseInfo.client
          .from('product_variants')
          .update({ stock: Math.max(0, ri.currentStock - ri.quantity) })
          .eq('id', ri.variantId);
      }
    }

    const createdRow = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
    const order = hydrateOrder(createdRow);
    const receiptToken = signReceiptToken(order.orderNumber);

    res.status(201).json({ order, receiptToken });
  } catch (err: any) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    res.status(400).json({ error: err.message || 'Could not place order.' });
  }
});

// Authenticated user order history
router.get('/orders', requireAuth, (req: AuthRequest, res) => {
  const rows = db
    .prepare('SELECT * FROM orders WHERE user_id = ? OR guest_email = ? ORDER BY id DESC')
    .all(req.user!.id, req.user!.email);
  res.json(rows.map(hydrateOrder));
});

// Track order by order number
router.get('/orders/track/:orderNumber', (req: AuthRequest, res) => {
  const orderNumber = req.params.orderNumber.trim().toUpperCase();
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNumber) as any;

  if (!row) {
    return res.status(404).json({ error: 'Order number not found. Try ZYR-2026-1042 for a sample track.' });
  }

  const order = hydrateOrder(row);
  const receiptToken = signReceiptToken(order.orderNumber);
  res.json({ order, receiptToken });
});

// GST Tax Invoice HTML download
router.get('/orders/:orderNumber/invoice', (req: AuthRequest, res) => {
  const orderNumber = req.params.orderNumber.trim().toUpperCase();
  const token = (req.query.token as string | undefined) || '';
  const row = db.prepare('SELECT * FROM orders WHERE UPPER(order_number) = ?').get(orderNumber) as any;

  if (!row) {
    return res.status(404).send('Order not found');
  }

  const isOwner = req.user && (row.user_id === req.user.id || row.guest_email === req.user.email);
  const validToken = token && token === signReceiptToken(row.order_number);
  const isSampleOrder = row.order_number === 'ZYR-2026-1042';

  if (!isOwner && !validToken && !isSampleOrder) {
    return res.status(403).send('Unauthorized to view this invoice');
  }

  const order = hydrateOrder(row);
  const escapeHtml = (str: string) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const taxableValue = Math.max(0, order.totalAmount - order.gstAmount);
  const cgst = Math.round(order.gstAmount / 2);
  const sgst = order.gstAmount - cgst;

  const itemRowsHtml = order.items
    .map(
      (item, i) => `
      <tr>
        <td>${i + 1}</td>
        <td><strong>${escapeHtml(item.productName)}</strong><br/><span style="color:#666;font-size:12px;">Size: ${escapeHtml(item.size)} · Colour: ${escapeHtml(item.colour)}</span></td>
        <td>${escapeHtml(item.hsnCode)}</td>
        <td style="text-align:right;">${item.quantity}</td>
        <td style="text-align:right;">₹${item.unitPrice.toLocaleString('en-IN')}</td>
        <td style="text-align:right;">₹${item.lineTotal.toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>ZYARO Tax Invoice — ${escapeHtml(order.orderNumber)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0a0a0a; margin: 40px; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #0a0a0a; padding-bottom: 20px; margin-bottom: 28px; }
    .brand { font-size: 28px; font-weight: 800; letter-spacing: 0.08em; }
    table { width: 100%; border-collapse: collapse; margin-top: 24px; }
    th, td { border-bottom: 1px solid #e4e4e7; padding: 12px 8px; text-align: left; font-size: 14px; }
    th { text-transform: uppercase; font-size: 11px; letter-spacing: 0.08em; color: #52525b; }
    .totals { width: 320px; margin-left: auto; margin-top: 24px; }
    .totals td { border: none; padding: 6px 0; }
    .grand { font-size: 18px; font-weight: 700; border-top: 2px solid #0a0a0a !important; padding-top: 12px !important; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom:20px;">
    <button onclick="window.print()" style="background:#0a0a0a;color:#fff;border:none;padding:10px 18px;cursor:pointer;font-weight:600;">Print / Save as PDF</button>
  </div>
  <div class="header">
    <div>
      <div class="brand">ZYARO</div>
      <div style="font-size:12px;color:#52525b;margin-top:6px;">
        ZYARO Performance Apparel Pvt. Ltd.<br/>
        142 Residency Road, Ashok Nagar, Bengaluru 560025<br/>
        GSTIN: 29AAACZ8841K1Z5
      </div>
    </div>
    <div style="text-align:right;font-size:13px;">
      <div style="font-weight:700;font-size:16px;">TAX INVOICE</div>
      <div>Invoice No: INV-${escapeHtml(order.orderNumber)}</div>
      <div>Order No: ${escapeHtml(order.orderNumber)}</div>
      <div>Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}</div>
      <div>Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus.toUpperCase()})</div>
    </div>
  </div>

  <div style="display:flex;justify-content:space-between;font-size:13px;line-height:1.6;">
    <div>
      <div style="text-transform:uppercase;font-size:11px;color:#52525b;font-weight:700;">Billed & Shipped To</div>
      <strong>${escapeHtml(order.shippingAddress.fullName)}</strong><br/>
      ${escapeHtml(order.shippingAddress.line1)}${order.shippingAddress.line2 ? ', ' + escapeHtml(order.shippingAddress.line2) : ''}<br/>
      ${escapeHtml(order.shippingAddress.city)}, ${escapeHtml(order.shippingAddress.state)} — ${escapeHtml(order.shippingAddress.pincode)}<br/>
      Phone: ${escapeHtml(order.shippingAddress.phone)} · Email: ${escapeHtml(order.guestEmail)}
    </div>
    <div style="text-align:right;">
      <div style="text-transform:uppercase;font-size:11px;color:#52525b;font-weight:700;">Logistics</div>
      AWB Tracking: ${escapeHtml(order.trackingNumber)}<br/>
      Status: ${escapeHtml(order.status)}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Item Description</th>
        <th>HSN</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${itemRowsHtml}
    </tbody>
  </table>

  <table class="totals">
    <tr><td>Subtotal</td><td style="text-align:right;">₹${order.subtotal.toLocaleString('en-IN')}</td></tr>
    ${order.discountAmount > 0 ? `<tr><td>Discount (${escapeHtml(order.couponCode || '')})</td><td style="text-align:right;">-₹${order.discountAmount.toLocaleString('en-IN')}</td></tr>` : ''}
    <tr><td>Shipping</td><td style="text-align:right;">${order.shippingFee === 0 ? 'FREE' : '₹' + order.shippingFee.toLocaleString('en-IN')}</td></tr>
    <tr><td>Taxable Value</td><td style="text-align:right;">₹${taxableValue.toLocaleString('en-IN')}</td></tr>
    <tr><td>CGST (6%)</td><td style="text-align:right;">₹${cgst.toLocaleString('en-IN')}</td></tr>
    <tr><td>SGST (6%)</td><td style="text-align:right;">₹${sgst.toLocaleString('en-IN')}</td></tr>
    <tr><td class="grand">Grand Total</td><td class="grand" style="text-align:right;">₹${order.totalAmount.toLocaleString('en-IN')}</td></tr>
  </table>
  <p style="margin-top:40px;font-size:11px;color:#71717a;">This is a computer-generated GST tax invoice issued by ZYARO Performance Apparel Pvt. Ltd. All prices inclusive of 12% GST.</p>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Content-Disposition', `inline; filename="ZYARO-Invoice-${order.orderNumber}.html"`);
  res.send(html);
});

// Contact Inquiry
router.post('/contact', (req, res) => {
  const { name, email, phone, subject, message } = req.body as {
    name?: string;
    email?: string;
    phone?: string;
    subject?: string;
    message?: string;
  };
  if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
    return res.status(400).json({ error: 'Name, email, subject, and message are required.' });
  }
  db.prepare(
    'INSERT INTO inquiries (name, email, phone, subject, message) VALUES (?, ?, ?, ?, ?)'
  ).run(name.trim(), email.trim().toLowerCase(), phone?.trim() || null, subject.trim(), message.trim());
  res.status(201).json({ ok: true, message: 'Inquiry received. Our athlete support team replies within 24 hours.' });
});

// Newsletter
router.post('/newsletter', (req, res) => {
  const { email } = req.body as { email?: string };
  const cleanEmail = (email || '').trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  db.prepare('INSERT OR IGNORE INTO newsletter_subscribers (email) VALUES (?)').run(cleanEmail);
  res.status(201).json({ ok: true, message: 'Subscribed to ZYARO drop alerts.' });
});

export default router;
