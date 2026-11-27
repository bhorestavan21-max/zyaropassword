import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Plus,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLoadingState } from '../components/BrandLogo';
import {
  checkPincodeServiceability,
  fetchUserAddresses,
  fetchUserProfile,
  placeOrderRpc,
} from '../lib/checkout';
import type { PincodeCheckResult, SavedAddress } from '../types/store';

export function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    authLoading,
    cart,
    cartLoading,
    cartSubtotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    clearCart,
    validateCart,
    showToast,
  } = useStore();

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | 'new'>('new');
  const [saveAddress, setSaveAddress] = useState(true);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');

  const [pincodeCheck, setPincodeCheck] = useState<PincodeCheckResult | null>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    validateCart();
  }, [validateCart]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    setFullName((v) => v || user.name || '');
    setEmail((v) => v || user.email || '');
    setPhone((v) => v || user.phone || '');

    fetchUserProfile(user.id).then((profile) => {
      if (cancelled) return;
      if (profile.fullName) setFullName((v) => v || profile.fullName || '');
      if (profile.email) setEmail((v) => v || profile.email || '');
      if (profile.phone) setPhone((v) => v || profile.phone || '');
    });

    setAddressesLoading(true);
    fetchUserAddresses(user.id)
      .then((list) => {
        if (cancelled) return;
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setFullName(def.fullName);
          setPhone(def.phone);
          setLine1(def.line1);
          setLine2(def.line2 || '');
          setCity(def.city);
          setState(def.state);
          setPincode(def.pincode);
          setSaveAddress(false);
        } else {
          setSelectedAddressId('new');
          setSaveAddress(true);
        }
      })
      .catch(() => {
        if (!cancelled) setSavedAddresses([]);
      })
      .finally(() => {
        if (!cancelled) setAddressesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Check serviceability automatically whenever a valid 6-digit pincode is present
  useEffect(() => {
    const cleanPin = pincode.trim().replace(/\D/g, '');
    if (cleanPin.length !== 6) {
      setPincodeCheck(null);
      return;
    }

    let cancelled = false;
    setCheckingPin(true);
    checkPincodeServiceability(cleanPin)
      .then((res) => {
        if (!cancelled) {
          setPincodeCheck(res);
          if (res.city && !city.trim()) setCity(res.city);
          if (res.state && !state.trim()) setState(res.state);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPincodeCheck({
            checked: false,
            pincode: cleanPin,
            serviceable: false,
            codAvailable: false,
            message: 'Unable to check pincode right now.',
          });
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingPin(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pincode]);

  const handleSelectSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 || '');
    setCity(addr.city);
    setState(addr.state);
    setPincode(addr.pincode);
    setSaveAddress(false);
    setSubmitError(null);
  };

  const handleSelectNewAddress = () => {
    setSelectedAddressId('new');
    setLine1('');
    setLine2('');
    setCity('');
    setState('');
    setPincode('');
    setPincodeCheck(null);
    setSaveAddress(true);
    setSubmitError(null);
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    setCouponFeedback(null);
    const res = await applyCoupon(couponInput.trim());
    if (res.ok) {
      setCouponInput('');
    } else {
      setCouponFeedback(res.message);
    }
    setApplyingCoupon(false);
  };

  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const shippingFee = cartSubtotal >= 999 || cartSubtotal === 0 ? 0 : 99;
  const grandTotal = afterDiscount + shippingFee;

  if (authLoading) return <BrandLoadingState label="LOADING CHECKOUT" />;
  if (!user) {
    const returnUrl = `${location.pathname}${location.search}`;
    return (
      <Navigate
        to={`/signin?redirect=${encodeURIComponent(returnUrl)}`}
        state={{ from: returnUrl }}
        replace
      />
    );
  }

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (cart.length === 0) return;

    const cleanPin = pincode.trim().replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanPin)) {
      setSubmitError('Please enter a valid 6-digit pincode.');
      return;
    }

    setProcessing(true);
    try {
      // Re-validate cart against live product_variants before checkout
      const { items: validatedCart, updated } = await validateCart();
      if (updated) {
        setProcessing(false);
        return;
      }
      if (validatedCart.length === 0) {
        setSubmitError('Your shopping bag is empty.');
        setProcessing(false);
        return;
      }

      // Live pincode & COD availability verification
      const pinStatus = await checkPincodeServiceability(cleanPin);
      setPincodeCheck(pinStatus);

      if (!pinStatus.serviceable) {
        setSubmitError('Delivery not available here');
        setProcessing(false);
        return;
      }
      if (!pinStatus.codAvailable) {
        setSubmitError('COD not available');
        setProcessing(false);
        return;
      }

      const result = await placeOrderRpc({
        items: validatedCart.map((i) => ({
          variant_id: i.variantId,
          quantity: i.quantity,
        })),
        address: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          line1: line1.trim(),
          line2: line2.trim() || null,
          city: city.trim(),
          state: state.trim(),
          pincode: cleanPin,
          save: saveAddress,
        },
        coupon: appliedCoupon?.code ?? null,
      });

      clearCart();
      showToast(`Order ${result.orderNumber} placed`);
      navigate(`/order-success?order=${encodeURIComponent(result.orderNumber)}`, {
        replace: true,
        state: {
          orderNumber: result.orderNumber,
          total: result.total,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to place order. Please try again.';
      setSubmitError(msg);
    } finally {
      setProcessing(false);
    }
  };

  if (cartLoading && cart.length === 0) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
        <div className="h-10 w-56 bg-zinc-200 animate-pulse mb-10" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="h-40 bg-zinc-200 animate-pulse" />
            <div className="h-56 bg-zinc-200 animate-pulse" />
          </div>
          <div className="lg:col-span-5 h-80 bg-zinc-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center">
        <h1 className="font-display text-4xl font-extrabold uppercase mb-3">Nothing to Checkout</h1>
        <Link to="/shop" className="text-xs font-bold uppercase tracking-[0.16em] underline">
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="border-b border-zinc-200 pb-5 mb-10 flex items-end justify-between flex-wrap gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1">
            SIGNED IN AS {user.email.toUpperCase()}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            Checkout
          </h1>
        </div>
        <Link to="/cart" className="text-xs font-bold uppercase tracking-[0.14em] underline">
          Edit Bag
        </Link>
      </div>

      <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left: Saved Addresses, Contact, Delivery Address, Payment */}
        <div className="lg:col-span-7 space-y-10">
          {(addressesLoading || savedAddresses.length > 0) && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  Saved Addresses
                </h2>
                <button
                  type="button"
                  onClick={handleSelectNewAddress}
                  className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-[0.12em] underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Use New Address
                </button>
              </div>

              {addressesLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="h-24 bg-zinc-100 animate-pulse" />
                  <div className="h-24 bg-zinc-100 animate-pulse" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressId === addr.id;
                    return (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleSelectSavedAddress(addr)}
                        className={`text-left p-4 border text-xs space-y-1 transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-[#0A0A0A] bg-[#F5F5F5]'
                            : 'border-zinc-300 bg-white hover:border-[#0A0A0A]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0A0A0A]">{addr.fullName}</span>
                          {addr.isDefault && (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                              DEFAULT
                            </span>
                          )}
                        </div>
                        <div className="text-zinc-600">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ''}
                        </div>
                        <div className="text-zinc-500">
                          {addr.city}, {addr.state} — {addr.pincode}
                        </div>
                        <div className="text-zinc-500">{addr.phone}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Customer Contact */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              01. Contact Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
            </div>
          </div>

          {/* Delivery Address */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              02. Delivery Address
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House / Flat No., Building, Street"
                  className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                  Address Line 2 (Optional)
                </label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Landmark, Area"
                  className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3.5 py-3 border border-zinc-300 text-sm focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 mb-1.5">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      setPincode(e.target.value.replace(/\D/g, ''));
                      setSubmitError(null);
                    }}
                    placeholder="560001"
                    className="w-full px-3.5 py-3 border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-[#0A0A0A]"
                  />
                </div>
              </div>

              {/* Pincode serviceability feedback */}
              {checkingPin && (
                <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5" />
                  Checking delivery & COD availability...
                </p>
              )}
              {!checkingPin && pincodeCheck && (
                <div
                  role="status"
                  className={`flex items-center gap-2 text-xs font-medium px-3.5 py-2.5 border ${
                    pincodeCheck.serviceable && pincodeCheck.codAvailable
                      ? 'border-zinc-300 bg-[#F5F5F5] text-[#0A0A0A]'
                      : 'border-[#DC2626] bg-red-50 text-[#DC2626]'
                  }`}
                >
                  {pincodeCheck.serviceable && pincodeCheck.codAvailable ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{pincodeCheck.message}</span>
                </div>
              )}

              <label className="inline-flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="h-4 w-4 accent-[#0A0A0A] border-zinc-300"
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-700">
                  Save this address
                </span>
              </label>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
              03. Payment Method
            </h2>
            <div className="p-5 border border-[#0A0A0A] bg-[#0A0A0A] text-white">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-bold uppercase tracking-[0.14em]">
                  Cash on Delivery (COD)
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                  SELECTED
                </span>
              </div>
              <p className="text-xs text-zinc-300">
                Pay via cash or UPI on doorstep delivery.
              </p>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 bg-[#F5F5F5] border border-zinc-200 p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
            Order Review
          </h2>

          <div className="divide-y divide-zinc-200 max-h-72 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.variantId} className="py-3 first:pt-0 flex justify-between gap-3 text-sm tabular-nums">
                <div>
                  <div className="font-semibold text-[#0A0A0A]">{item.name}</div>
                  <div className="text-xs text-zinc-500">
                    {item.size} · {item.colour} · Qty {item.quantity}
                  </div>
                </div>
                <div className="font-semibold">
                  ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                </div>
              </div>
            ))}
          </div>

          {/* Coupon Code Box */}
          <div className="border-t border-zinc-200 pt-4">
            <label className="block text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500 mb-2">
              Promo / Coupon Code
            </label>
            {appliedCoupon ? (
              <div className="flex items-center justify-between p-3 bg-white border border-[#0A0A0A] text-xs">
                <span className="font-bold uppercase tracking-wider inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  {appliedCoupon.code} (-₹{appliedCoupon.discountAmount.toLocaleString('en-IN')})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removeCoupon();
                    setCouponFeedback(null);
                  }}
                  className="text-zinc-500 hover:text-[#DC2626] underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponFeedback) setCouponFeedback(null);
                    }}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2.5 bg-white border border-zinc-300 text-xs font-semibold uppercase tracking-wider focus:outline-none focus:border-[#0A0A0A]"
                  />
                  <button
                    type="button"
                    disabled={applyingCoupon}
                    onClick={handleApplyCoupon}
                    className="px-4 py-2.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50"
                  >
                    {applyingCoupon ? '...' : 'Apply'}
                  </button>
                </div>
                {couponFeedback && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                    {couponFeedback}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2.5 text-sm border-t border-zinc-200 pt-4 tabular-nums">
            <div className="flex justify-between text-zinc-700">
              <span>Subtotal</span>
              <span>₹{cartSubtotal.toLocaleString('en-IN')}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-[#0A0A0A] font-medium">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>-₹{discount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-700">
              <span>Shipping</span>
              <span>{shippingFee === 0 ? 'FREE' : `₹${shippingFee}`}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#0A0A0A] border-t border-zinc-300 pt-3">
              <span>Estimated Payable Total</span>
              <span>₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Totals shown are only estimates; the server decides the final amount.
            </p>
          </div>

          <div>
            <button
              type="submit"
              disabled={
                processing ||
                checkingPin ||
                (pincodeCheck !== null &&
                  (!pincodeCheck.serviceable || !pincodeCheck.codAvailable))
              }
              className="w-full py-4 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {processing
                ? 'Placing Order...'
                : `Place COD Order · ₹${grandTotal.toLocaleString('en-IN')}`}
            </button>

            {submitError && (
              <p
                role="alert"
                className="mt-3 text-xs font-semibold text-[#DC2626] bg-red-50 border border-[#DC2626] px-3.5 py-2.5"
              >
                {submitError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="h-4 w-4" />
            <span>Secure Checkout · Free Shipping Above ₹999</span>
          </div>
        </aside>
      </form>
    </div>
  );
}
