import { isSupabaseEnvMissing, supabase } from './supabase';
import type {
  CouponPreviewResult,
  CustomerOrder,
  CustomerOrderItem,
  CustomerOrderShippingAddress,
  OrderStatusHistoryEntry,
  PincodeCheckResult,
  PlaceOrderResult,
  SavedAddress,
} from '../types/store';

function requireSupabase() {
  if (isSupabaseEnvMissing || !supabase) {
    throw new Error('Supabase configuration is missing.');
  }
  return supabase;
}

export function formatOrderStatus(status: string): string {
  const normalized = status.trim().toLowerCase();
  const labels: Record<string, string> = {
    placed: 'Placed',
    confirmed: 'Confirmed',
    packed: 'Packed',
    shipped: 'Shipped',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    return_requested: 'Return Requested',
    returned: 'Returned',
  };
  if (labels[normalized]) return labels[normalized];
  return normalized
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export async function previewCouponRpc(
  code: string,
  subtotal: number
): Promise<CouponPreviewResult> {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) {
    return { valid: false, code: '', discountAmount: 0, message: 'Please enter a coupon code.' };
  }

  try {
    const client = requireSupabase();
    const { data, error } = await client.rpc('preview_coupon', {
      p_code: cleanCode,
      p_subtotal: subtotal,
    });

    if (error) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        message: error.message || 'Invalid coupon code.',
      };
    }

    const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null | undefined;
    if (!row || typeof row !== 'object') {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        message: 'Invalid coupon code.',
      };
    }

    const isExplicitlyInvalid = row.valid === false || row.is_valid === false || Boolean(row.error);
    if (isExplicitlyInvalid) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        message: String(row.message || row.error || 'Invalid coupon code.'),
      };
    }

    const discountAmount = Number(
      row.discount_amount ?? row.discount ?? row.discount_value ?? 0
    );
    const resolvedCode = String(row.code || cleanCode).toUpperCase();

    if (row.valid !== true && row.is_valid !== true && (!Number.isFinite(discountAmount) || discountAmount <= 0)) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        message: String(row.message || 'Invalid coupon code.'),
      };
    }

    return {
      valid: true,
      code: resolvedCode,
      discountAmount: Number.isFinite(discountAmount) ? Math.max(0, discountAmount) : 0,
      message: String(row.message || `Coupon ${resolvedCode} applied`),
    };
  } catch (err) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      message: err instanceof Error ? err.message : 'Could not validate coupon.',
    };
  }
}

export async function checkPincodeServiceability(pincode: string): Promise<PincodeCheckResult> {
  const cleanPin = pincode.trim().replace(/\D/g, '');
  if (!/^\d{6}$/.test(cleanPin)) {
    return {
      checked: false,
      pincode: cleanPin,
      serviceable: false,
      codAvailable: false,
      message: 'Please enter a valid 6-digit pincode.',
    };
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('serviceable_pincodes')
    .select('*')
    .eq('pincode', cleanPin)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || 'Could not verify pincode availability.');
  }

  if (!data) {
    return {
      checked: true,
      pincode: cleanPin,
      serviceable: false,
      codAvailable: false,
      message: 'Delivery not available here',
    };
  }

  const row = data as Record<string, unknown>;
  const codAvailable = row.cod_available !== false;
  const estimatedDays =
    typeof row.estimated_days === 'number'
      ? row.estimated_days
      : typeof row.delivery_days === 'number'
      ? row.delivery_days
      : null;
  const city = typeof row.city === 'string' ? row.city : null;
  const state = typeof row.state === 'string' ? row.state : null;

  if (!codAvailable) {
    return {
      checked: true,
      pincode: cleanPin,
      serviceable: true,
      codAvailable: false,
      estimatedDays,
      city,
      state,
      message: 'COD not available',
    };
  }

  return {
    checked: true,
    pincode: cleanPin,
    serviceable: true,
    codAvailable: true,
    estimatedDays,
    city,
    state,
    message: estimatedDays
      ? `Delivery available in ${estimatedDays} days · COD available`
      : 'Delivery & COD available at this pincode',
  };
}

export async function fetchUserProfile(userId: string): Promise<{
  fullName: string | null;
  phone: string | null;
  email: string | null;
}> {
  if (!userId || isSupabaseEnvMissing || !supabase) {
    return { fullName: null, phone: null, email: null };
  }
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      return { fullName: null, phone: null, email: null };
    }
    const row = data as Record<string, unknown>;
    return {
      fullName: typeof row.full_name === 'string' ? row.full_name : typeof row.name === 'string' ? row.name : null,
      phone: typeof row.phone === 'string' ? row.phone : null,
      email: typeof row.email === 'string' ? row.email : null,
    };
  } catch {
    return { fullName: null, phone: null, email: null };
  }
}

function mapAddressRow(row: Record<string, unknown>): SavedAddress {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    fullName: String(row.full_name ?? ''),
    phone: String(row.phone ?? ''),
    line1: String(row.line1 ?? ''),
    line2: row.line2 ? String(row.line2) : null,
    city: String(row.city ?? ''),
    state: String(row.state ?? ''),
    pincode: String(row.pincode ?? ''),
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at ? String(row.created_at) : undefined,
  };
}

export async function fetchUserAddresses(userId: string): Promise<SavedAddress[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load saved addresses.');
  }

  return ((data ?? []) as Record<string, unknown>[]).map(mapAddressRow);
}

export interface AddressInput {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export async function createUserAddress(
  userId: string,
  input: AddressInput
): Promise<SavedAddress> {
  const client = requireSupabase();

  if (input.isDefault) {
    await client
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId);
  }

  const { data, error } = await client
    .from('addresses')
    .insert({
      user_id: userId,
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      line1: input.line1.trim(),
      line2: input.line2?.trim() || null,
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
      is_default: Boolean(input.isDefault),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to save address.');
  }

  return mapAddressRow(data as Record<string, unknown>);
}

export async function updateUserAddress(
  userId: string,
  addressId: string,
  input: AddressInput
): Promise<SavedAddress> {
  const client = requireSupabase();

  if (input.isDefault) {
    await client
      .from('addresses')
      .update({ is_default: false })
      .eq('user_id', userId)
      .neq('id', addressId);
  }

  const { data, error } = await client
    .from('addresses')
    .update({
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      line1: input.line1.trim(),
      line2: input.line2?.trim() || null,
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
      is_default: Boolean(input.isDefault),
    })
    .eq('id', addressId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to update address.');
  }

  return mapAddressRow(data as Record<string, unknown>);
}

export async function deleteUserAddress(userId: string, addressId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('addresses')
    .delete()
    .eq('id', addressId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Failed to delete address.');
  }
}

export async function setDefaultUserAddress(userId: string, addressId: string): Promise<void> {
  const client = requireSupabase();
  const { error: clearError } = await client
    .from('addresses')
    .update({ is_default: false })
    .eq('user_id', userId);

  if (clearError) {
    throw new Error(clearError.message || 'Failed to update default address.');
  }

  const { error: setError } = await client
    .from('addresses')
    .update({ is_default: true })
    .eq('id', addressId)
    .eq('user_id', userId);

  if (setError) {
    throw new Error(setError.message || 'Failed to set default address.');
  }
}

export interface PlaceOrderPayload {
  items: Array<{ variant_id: string; quantity: number }>;
  address: {
    full_name: string;
    phone: string;
    line1: string;
    line2?: string | null;
    city: string;
    state: string;
    pincode: string;
    save: boolean;
  };
  coupon: string | null;
}

export async function placeOrderRpc(payload: PlaceOrderPayload): Promise<PlaceOrderResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('place_order', {
    p_items: payload.items,
    p_address: {
      ...payload.address,
      line2: payload.address.line2?.trim() || null,
    },
    p_coupon: payload.coupon || null,
  });

  if (error) {
    throw new Error(error.message || 'Could not place order.');
  }

  const res = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null | undefined;
  if (!res || typeof res !== 'object') {
    throw new Error('Order could not be confirmed. Please try again.');
  }

  if (res.success === false || res.error) {
    throw new Error(String(res.error || res.message || 'Could not place order.'));
  }

  const orderNumber = String(res.order_number || '');
  const orderId = String(res.order_id || res.id || '');
  const total = Number(res.total ?? res.total_amount ?? 0);

  if (!orderNumber && !orderId) {
    throw new Error(String(res.message || 'Order placement failed.'));
  }

  return {
    orderId,
    orderNumber: orderNumber || orderId,
    total: Number.isFinite(total) ? total : 0,
  };
}

function mapOrderShippingAddress(row: Record<string, unknown>): CustomerOrderShippingAddress {
  const nested =
    row.shipping_address && typeof row.shipping_address === 'object'
      ? (row.shipping_address as Record<string, unknown>)
      : null;

  const src = nested || row;
  return {
    fullName: String(
      src.full_name ?? row.shipping_full_name ?? row.shipping_name ?? row.customer_name ?? ''
    ),
    phone: String(src.phone ?? row.shipping_phone ?? row.customer_phone ?? ''),
    line1: String(src.line1 ?? row.shipping_line1 ?? row.address_line1 ?? ''),
    line2:
      src.line2 || row.shipping_line2 || row.address_line2
        ? String(src.line2 ?? row.shipping_line2 ?? row.address_line2)
        : null,
    city: String(src.city ?? row.shipping_city ?? ''),
    state: String(src.state ?? row.shipping_state ?? ''),
    pincode: String(src.pincode ?? row.shipping_pincode ?? ''),
  };
}

function mapOrderItemRow(row: Record<string, unknown>, orderId: string): CustomerOrderItem {
  const quantity = Number(row.quantity ?? 1);
  const unitPrice = Number(row.unit_price ?? 0);
  const lineTotalRaw = row.line_total ?? row.total ?? quantity * unitPrice;
  return {
    id: String(row.id ?? `${orderId}-${row.product_name ?? 'item'}`),
    orderId,
    productName: String(row.product_name ?? ''),
    size: String(row.size ?? ''),
    colour: String(row.colour ?? ''),
    quantity,
    unitPrice,
    lineTotal: Number(lineTotalRaw),
  };
}

function mapOrderRow(row: Record<string, unknown>): CustomerOrder {
  const id = String(row.id);
  const rawItems = Array.isArray(row.order_items)
    ? (row.order_items as Record<string, unknown>[])
    : [];

  return {
    id,
    userId: String(row.user_id ?? ''),
    orderNumber: String(row.order_number ?? id),
    placedAt: String(row.placed_at ?? row.created_at ?? new Date().toISOString()),
    status: String(row.status ?? 'placed'),
    subtotal: Number(row.subtotal ?? 0),
    discountAmount: Number(row.discount_amount ?? row.discount ?? 0),
    shippingFee: Number(row.shipping_fee ?? 0),
    total: Number(row.total ?? row.total_amount ?? 0),
    paymentMethod: String(row.payment_method ?? 'cod'),
    paymentStatus: String(row.payment_status ?? 'pending'),
    couponCode: row.coupon_code ? String(row.coupon_code) : null,
    shippingAddress: mapOrderShippingAddress(row),
    items: rawItems.map((item) => mapOrderItemRow(item, id)),
  };
}

export async function fetchUserOrders(userId: string): Promise<CustomerOrder[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('orders')
    .select('*, order_items(*)')
    .eq('user_id', userId)
    .order('placed_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load your orders.');
  }

  return ((data ?? []) as Record<string, unknown>[]).map(mapOrderRow);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function fetchOrderDetail(
  userId: string,
  orderIdentifier: string
): Promise<CustomerOrder | null> {
  const client = requireSupabase();
  const cleanId = orderIdentifier.trim();
  if (!cleanId) return null;

  let query = client.from('orders').select('*, order_items(*)').eq('user_id', userId);
  if (UUID_REGEX.test(cleanId)) {
    query = query.or(`id.eq.${cleanId},order_number.eq.${cleanId}`);
  } else {
    query = query.eq('order_number', cleanId);
  }

  const { data, error } = await query.maybeSingle();
  if (error) {
    throw new Error(error.message || 'Failed to load order details.');
  }
  if (!data) return null;

  const order = mapOrderRow(data as Record<string, unknown>);

  const { data: historyData, error: historyError } = await client
    .from('order_status_history')
    .select('*')
    .eq('order_id', order.id);

  if (!historyError && Array.isArray(historyData)) {
    const mappedHistory: OrderStatusHistoryEntry[] = (
      historyData as Record<string, unknown>[]
    ).map((entry) => ({
      id: String(entry.id ?? `${entry.status}-${entry.created_at ?? ''}`),
      orderId: String(entry.order_id ?? order.id),
      status: String(entry.status ?? ''),
      note: entry.note
        ? String(entry.note)
        : entry.message
        ? String(entry.message)
        : entry.comment
        ? String(entry.comment)
        : null,
      createdAt: String(entry.created_at ?? entry.changed_at ?? order.placedAt),
    }));

    mappedHistory.sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    order.history = mappedHistory;
  } else {
    order.history = [];
  }

  return order;
}
