export type Gender = 'men' | 'women' | 'unisex';

export type CategorySlug =
  | 't-shirts'
  | 'pants'
  | 'shorts'
  | 'bags'
  | 'compression-wear'
  | (string & {});

export interface SizeChartData {
  unit?: string;
  columns?: string[];
  rows?: Array<Record<string, string | number>>;
  note?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: CategorySlug;
  description?: string;
  imageUrl: string | null;
  sizeChart?: SizeChartData | Array<Record<string, string | number>> | Record<string, unknown> | null;
  sortOrder: number;
}

export interface ProductVariant {
  id: string;
  productId: string;
  size: string;
  colour: string;
  colourHex: string;
  stock: number;
  sku: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string | null;
  viewLabel?: string;
  altText: string;
  isPlaceholder: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: CategorySlug;
  categorySizeChart?: Category['sizeChart'];
  name: string;
  slug: string;
  gender: Gender;
  price: number;
  discountPrice: number | null;
  description: string;
  details: string[];
  fabricSpec?: string;
  fitType?: string;
  hsnCode?: string;
  isNewArrival: boolean;
  isBestSeller: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  createdAt?: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface BannerSlide {
  id: string;
  imageUrl: string;
  mobileImageUrl: string | null;
  altText: string;
  buttonText: string;
  buttonLink: string;
  sortOrder: number;
}

export interface TestimonialItem {
  id: string;
  name: string;
  city: string;
  rating: number;
  review: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export interface Review {
  id: string;
  productId: string;
  userId: string | null;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: 'customer' | 'admin';
  authProvider: 'email' | 'google';
  emailVerified?: boolean;
  createdAt: string;
}

export interface Address {
  id: number;
  userId: number;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface CartStorageItem {
  variant_id: string;
  quantity: number;
}

export interface CartItem {
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  categoryName: string;
  gender: Gender;
  size: string;
  colour: string;
  colourHex: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  maxStock: number;
  imageUrl: string | null;
  isPlaceholder: boolean;
  hsnCode: string;
}

export interface Coupon {
  code: string;
  discountType: 'percentage' | 'flat';
  discountValue: number;
  minOrder: number;
  maxDiscount: number | null;
  description: string;
}

export interface OrderItem {
  id: string | number;
  orderId: string | number;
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
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  guestEmail: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  paymentMethod: 'razorpay' | 'cod';
  paymentStatus: 'paid' | 'pending' | 'failed';
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  couponCode: string | null;
  discountAmount: number;
  subtotal: number;
  shippingFee: number;
  gstAmount: number;
  totalAmount: number;
  status: 'Confirmed' | 'Packed' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  trackingNumber: string;
  estimatedDelivery: string;
  emailConfirmationSent: boolean;
  createdAt: string;
  items: OrderItem[];
}

export type OrderStatusCode =
  | 'placed'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'return_requested'
  | 'returned';

export interface SavedAddress {
  id: string;
  userId: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  createdAt?: string;
}

export interface PincodeCheckResult {
  checked: boolean;
  pincode: string;
  serviceable: boolean;
  codAvailable: boolean;
  estimatedDays?: number | null;
  city?: string | null;
  state?: string | null;
  message: string;
}

export interface CouponPreviewResult {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
}

export interface CustomerOrderItem {
  id: string;
  orderId: string;
  productName: string;
  size: string;
  colour: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderStatusHistoryEntry {
  id: string;
  orderId: string;
  status: string;
  note: string | null;
  createdAt: string;
}

export interface CustomerOrderShippingAddress {
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
}

export interface CustomerOrder {
  id: string;
  userId: string;
  orderNumber: string;
  placedAt: string;
  status: string;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  couponCode: string | null;
  shippingAddress: CustomerOrderShippingAddress;
  items: CustomerOrderItem[];
  history?: OrderStatusHistoryEntry[];
}

export interface PlaceOrderResult {
  orderId: string;
  orderNumber: string;
  total: number;
}

