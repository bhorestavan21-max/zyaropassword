import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import { fetchCategories, validateCartEntries } from '../lib/catalog';
import { previewCouponRpc } from '../lib/checkout';
import type { CartItem, CartStorageItem, Category, User } from '../types/store';

interface ToastState {
  message: string;
  type: 'info' | 'error';
}

interface StoreContextValue {
  user: User | null;
  authToken: string | null;
  authLoading: boolean;
  categories: Category[];
  categoriesLoading: boolean;
  categoriesError: string | null;
  refreshCategories: () => Promise<void>;
  cart: CartItem[];
  cartLoading: boolean;
  cartCount: number;
  cartSubtotal: number;
  wishlistIds: string[];
  appliedCoupon: { code: string; discountAmount: number; description: string } | null;
  toast: ToastState | null;
  showToast: (message: string, type?: 'info' | 'error') => void;
  logout: () => Promise<void>;
  addToCart: (item: CartItem) => void;
  updateCartQty: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
  validateCart: () => Promise<{ items: CartItem[]; updated: boolean }>;
  toggleWishlist: (productId: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  apiFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'zyaro_cart_v1';
const WISHLIST_STORAGE_KEY = 'zyaro_wishlist_v1';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CART_UPDATED_MESSAGE = 'Some items were updated. Please add them again.';

function readStoredCartEntries(): { entries: CartStorageItem[]; hadLegacyData: boolean } {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return { entries: [], hadLegacyData: false };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(CART_STORAGE_KEY);
      return { entries: [], hadLegacyData: true };
    }

    let hadLegacyData = false;
    const deduped = new Map<string, number>();

    for (const item of parsed) {
      if (!item || typeof item !== 'object') {
        hadLegacyData = true;
        continue;
      }
      const rec = item as Record<string, unknown>;
      // Only accept strict { variant_id: UUID, quantity: number } entries; discard legacy hardcoded IDs/objects
      const hasLegacyFields =
        'variantId' in rec ||
        'productId' in rec ||
        'name' in rec ||
        'unitPrice' in rec;
      const vid = typeof rec.variant_id === 'string' ? rec.variant_id.trim() : '';
      const qty = Number(rec.quantity);

      if (hasLegacyFields || !UUID_REGEX.test(vid) || !Number.isFinite(qty) || qty < 1) {
        hadLegacyData = true;
        continue;
      }

      const cleanQty = Math.floor(qty);
      deduped.set(vid, (deduped.get(vid) ?? 0) + cleanQty);
    }

    const entries = Array.from(deduped.entries()).map(([variant_id, quantity]) => ({
      variant_id,
      quantity,
    }));

    if (hadLegacyData) {
      if (entries.length === 0) {
        localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(entries));
      }
    }

    return { entries, hadLegacyData };
  } catch {
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    return { entries: [], hadLegacyData: true };
  }
}

function persistCartEntries(entries: CartStorageItem[]) {
  try {
    const minimal: CartStorageItem[] = entries
      .filter((e) => UUID_REGEX.test(e.variant_id) && e.quantity > 0)
      .map((e) => ({
        variant_id: e.variant_id,
        quantity: Math.floor(e.quantity),
      }));
    if (minimal.length === 0) {
      localStorage.removeItem(CART_STORAGE_KEY);
    } else {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(minimal));
    }
  } catch {
    // ignore storage errors
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser, session, fullName, loading: authLoading, signOut } = useAuth();

  const user = useMemo<User | null>(() => {
    if (!authUser) return null;
    const meta = (authUser.user_metadata || {}) as Record<string, unknown>;
    const appMeta = (authUser.app_metadata || {}) as Record<string, unknown>;
    const rawPhone =
      (typeof authUser.phone === 'string' && authUser.phone.trim()) ||
      (typeof meta.phone === 'string' && meta.phone.trim()) ||
      null;
    return {
      id: authUser.id,
      email: authUser.email || '',
      name: fullName,
      phone: rawPhone,
      role: 'customer',
      authProvider: appMeta.provider === 'google' ? 'google' : 'email',
      emailVerified: Boolean(authUser.email_confirmed_at),
      createdAt: authUser.created_at,
    };
  }, [authUser, fullName]);

  const authToken = session?.access_token ?? null;

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);

  const initialCartRef = useRef<{ entries: CartStorageItem[]; hadLegacyData: boolean } | null>(null);
  if (!initialCartRef.current) {
    initialCartRef.current = readStoredCartEntries();
  }

  const [cartEntries, setCartEntries] = useState<CartStorageItem[]>(initialCartRef.current.entries);
  const cartEntriesRef = useRef<CartStorageItem[]>(initialCartRef.current.entries);
  const [cart, setCart] = useState<CartItem[]>([]);
  const cartRef = useRef<CartItem[]>([]);
  const [cartLoading, setCartLoading] = useState<boolean>(
    initialCartRef.current.entries.length > 0
  );

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved) as unknown[];
      return parsed.map((id) => String(id)).filter((id) => UUID_REGEX.test(id));
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, type: 'info' | 'error' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3600);
  }, []);

  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers = new Headers(options.headers);
      if (!headers.has('Content-Type') && options.body) {
        headers.set('Content-Type', 'application/json');
      }
      if (authToken) {
        headers.set('Authorization', `Bearer ${authToken}`);
      }
      return fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });
    },
    [authToken]
  );

  useEffect(() => {
    cartEntriesRef.current = cartEntries;
    persistCartEntries(cartEntries);
  }, [cartEntries]);

  useEffect(() => {
    cartRef.current = cart;
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const validateCart = useCallback(async (): Promise<{ items: CartItem[]; updated: boolean }> => {
    const currentEntries = cartEntriesRef.current;
    if (currentEntries.length === 0) {
      setCart([]);
      setCartLoading(false);
      return { items: [], updated: false };
    }

    setCartLoading(true);
    try {
      const result = await validateCartEntries(currentEntries);
      cartEntriesRef.current = result.validEntries;
      setCartEntries(result.validEntries);
      persistCartEntries(result.validEntries);
      cartRef.current = result.hydratedItems;
      setCart(result.hydratedItems);

      const updated = result.removedAny || result.updatedAny;
      if (updated) {
        showToast(CART_UPDATED_MESSAGE);
      }
      return { items: result.hydratedItems, updated };
    } catch {
      return { items: cartRef.current, updated: false };
    } finally {
      setCartLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    validateCart();
  }, [validateCart]);

  const refreshCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const cats = await fetchCategories();
      setCategories(cats);
    } catch (err) {
      setCategoriesError(err instanceof Error ? err.message : 'Failed to load categories.');
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCategories();
  }, [refreshCategories]);

  const logout = useCallback(async () => {
    await signOut();
    showToast('Signed out');
  }, [signOut, showToast]);

  const addToCart = useCallback(
    (item: CartItem) => {
      if (!UUID_REGEX.test(item.variantId)) {
        showToast(CART_UPDATED_MESSAGE);
        return;
      }

      setCartEntries((prev) => {
        const existing = prev.find((e) => e.variant_id === item.variantId);
        const nextEntries = existing
          ? prev.map((e) =>
              e.variant_id === item.variantId
                ? { ...e, quantity: Math.min(item.maxStock, e.quantity + item.quantity) }
                : e
            )
          : [...prev, { variant_id: item.variantId, quantity: Math.min(item.maxStock, item.quantity) }];
        cartEntriesRef.current = nextEntries;
        persistCartEntries(nextEntries);
        return nextEntries;
      });

      setCart((prev) => {
        const existing = prev.find((i) => i.variantId === item.variantId);
        const nextCart = existing
          ? prev.map((i) =>
              i.variantId === item.variantId
                ? { ...i, quantity: Math.min(item.maxStock, i.quantity + item.quantity) }
                : i
            )
          : [...prev, { ...item, quantity: Math.min(item.maxStock, item.quantity) }];
        cartRef.current = nextCart;
        return nextCart;
      });

      showToast(`Added ${item.name} (${item.size}) to bag`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setCartEntries((prev) => {
        const next = prev.filter((e) => e.variant_id !== variantId);
        cartEntriesRef.current = next;
        persistCartEntries(next);
        return next;
      });
      setCart((prev) => {
        const next = prev.filter((i) => i.variantId !== variantId);
        cartRef.current = next;
        return next;
      });
      return;
    }

    const matched = cartRef.current.find((i) => i.variantId === variantId);
    const maxStock = matched ? matched.maxStock : quantity;
    const clampedQty = Math.min(maxStock, Math.floor(quantity));

    setCartEntries((prev) => {
      const next = prev.map((e) =>
        e.variant_id === variantId ? { ...e, quantity: clampedQty } : e
      );
      cartEntriesRef.current = next;
      persistCartEntries(next);
      return next;
    });

    setCart((prev) => {
      const next = prev.map((i) =>
        i.variantId === variantId ? { ...i, quantity: clampedQty } : i
      );
      cartRef.current = next;
      return next;
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCartEntries((prev) => {
      const next = prev.filter((e) => e.variant_id !== variantId);
      cartEntriesRef.current = next;
      persistCartEntries(next);
      return next;
    });
    setCart((prev) => {
      const next = prev.filter((i) => i.variantId !== variantId);
      cartRef.current = next;
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    cartEntriesRef.current = [];
    setCartEntries([]);
    persistCartEntries([]);
    cartRef.current = [];
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const isCurrentlySaved = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        isCurrentlySaved ? prev.filter((id) => id !== productId) : [productId, ...prev]
      );
      showToast(isCurrentlySaved ? 'Removed from wishlist' : 'Saved to wishlist');
    },
    [wishlistIds, showToast]
  );

  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const applyCoupon = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      const result = await previewCouponRpc(code, cartSubtotal);
      if (!result.valid) {
        showToast(result.message || 'Invalid coupon', 'error');
        return { ok: false, message: result.message || 'Invalid coupon' };
      }
      setAppliedCoupon({
        code: result.code,
        discountAmount: result.discountAmount,
        description: result.message,
      });
      showToast(`Coupon ${result.code} applied`);
      return { ok: true, message: result.message };
    },
    [cartSubtotal, showToast]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const appliedCouponCode = appliedCoupon?.code ?? null;
  useEffect(() => {
    if (!appliedCouponCode) return;
    if (cartSubtotal === 0) {
      setAppliedCoupon(null);
      return;
    }
    let cancelled = false;
    previewCouponRpc(appliedCouponCode, cartSubtotal).then((result) => {
      if (cancelled) return;
      if (!result.valid) {
        setAppliedCoupon(null);
      } else {
        setAppliedCoupon((prev) =>
          prev &&
          prev.code === result.code &&
          prev.discountAmount === result.discountAmount &&
          prev.description === result.message
            ? prev
            : {
                code: result.code,
                discountAmount: result.discountAmount,
                description: result.message,
              }
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [cartSubtotal, appliedCouponCode]);

  return (
    <StoreContext.Provider
      value={{
        user,
        authToken,
        authLoading,
        categories,
        categoriesLoading,
        categoriesError,
        refreshCategories,
        cart,
        cartLoading,
        cartCount,
        cartSubtotal,
        wishlistIds,
        appliedCoupon,
        toast,
        showToast,
        logout,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        validateCart,
        toggleWishlist,
        applyCoupon,
        removeCoupon,
        apiFetch,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider shadow-lg border transition-all ${
            toast.type === 'error'
              ? 'bg-[#DC2626] text-white border-[#DC2626]'
              : 'bg-[#0A0A0A] text-white border-zinc-800'
          }`}
        >
          {toast.message}
        </div>
      )}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
