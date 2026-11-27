import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ArrowRight, Tag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductVisual } from '../components/ProductVisual';
import type { CategorySlug } from '../types/store';

export function CartPage() {
  const {
    cart,
    cartLoading,
    cartSubtotal,
    appliedCoupon,
    updateCartQty,
    removeFromCart,
    applyCoupon,
    removeCoupon,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const afterDiscount = Math.max(0, cartSubtotal - discount);
  const shippingFee = cartSubtotal >= 999 || cartSubtotal === 0 ? 0 : 99;
  const grandTotal = afterDiscount + shippingFee;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponFeedback(null);
    const res = await applyCoupon(couponInput.trim());
    if (res.ok) {
      setCouponInput('');
    } else {
      setCouponFeedback(res.message);
    }
    setApplying(false);
  };

  if (cartLoading && cart.length === 0) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
        <div className="h-10 w-64 bg-zinc-200 animate-pulse mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-8 space-y-6">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div key={idx} className="flex gap-5 pb-6 border-b border-zinc-200">
                <div className="w-24 sm:w-32 aspect-[4/5] bg-zinc-200 animate-pulse shrink-0" />
                <div className="flex-1 space-y-3">
                  <div className="h-3 w-28 bg-zinc-200 animate-pulse" />
                  <div className="h-5 w-52 bg-zinc-200 animate-pulse" />
                  <div className="h-3 w-36 bg-zinc-200 animate-pulse" />
                </div>
              </div>
            ))}
          </div>
          <div className="lg:col-span-4 h-72 bg-zinc-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-24 text-center">
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight mb-3">
          Your Bag Is Empty
        </h1>
        <p className="text-sm text-zinc-600 mb-8 max-w-md mx-auto">
          Explore ZYARO performance tees, woven pants, running shorts, ballistic bags, and compression wear.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800 transition-colors"
        >
          Shop Collection
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight mb-8 border-b border-zinc-200 pb-5">
        Shopping Bag ({cart.reduce((s, i) => s + i.quantity, 0)})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        {/* Items List */}
        <div className="lg:col-span-8 divide-y divide-zinc-200">
          {cart.map((item) => (
            <div key={item.variantId} className="py-6 first:pt-0 flex gap-5">
              <Link
                to={`/product/${item.slug}`}
                className="w-24 sm:w-32 aspect-[4/5] bg-[#F4F4F5] shrink-0 overflow-hidden block"
              >
                <ProductVisual
                  url={item.imageUrl}
                  alt={item.name}
                  isPlaceholder={item.isPlaceholder}
                  categorySlug={item.categoryName.toLowerCase().replace(/\s+/g, '-') as CategorySlug}
                  productName={item.name}
                />
              </Link>

              <div className="flex-1 flex flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                      {item.categoryName.toLowerCase() === 'bags'
                        ? item.categoryName.toUpperCase()
                        : `${item.gender.toUpperCase()} · ${item.categoryName.toUpperCase()}`}
                    </div>
                    <Link
                      to={`/product/${item.slug}`}
                      className="text-base font-bold text-[#0A0A0A] hover:underline mt-0.5 block"
                    >
                      {item.name}
                    </Link>
                    <div className="text-xs text-zinc-600 mt-1">
                      Colour: {item.colour} · Size: {item.size}
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="text-base font-bold text-[#0A0A0A]">
                      ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                    </div>
                    {item.originalPrice > item.unitPrice && (
                      <div className="text-xs text-zinc-400 line-through">
                        ₹{(item.originalPrice * item.quantity).toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4">
                  <div className="inline-flex items-center border border-zinc-300">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.variantId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="h-9 w-9 flex items-center justify-center hover:bg-zinc-100 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.maxStock}
                      onClick={() => updateCartQty(item.variantId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="h-9 w-9 flex items-center justify-center hover:bg-zinc-100 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.variantId)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-zinc-500 hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary & Coupon */}
        <aside className="lg:col-span-4 bg-[#F5F5F5] border border-zinc-200 p-6 sm:p-8 space-y-6">
          <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight">
            Order Summary
          </h2>

          {/* Coupon Form */}
          <div>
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
                <form onSubmit={handleApplyCoupon} className="flex gap-2">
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
                    type="submit"
                    disabled={applying}
                    className="px-4 py-2.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer disabled:opacity-50"
                  >
                    {applying ? '...' : 'Apply'}
                  </button>
                </form>
                {couponFeedback && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-[#DC2626]">
                    {couponFeedback}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="space-y-3 text-sm border-t border-zinc-200 pt-4 tabular-nums">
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
            {shippingFee > 0 && (
              <p className="text-[11px] text-zinc-500">
                Add ₹{(999 - cartSubtotal).toLocaleString('en-IN')} more for free shipping.
              </p>
            )}
            <div className="flex justify-between text-base font-bold text-[#0A0A0A] border-t border-zinc-300 pt-3">
              <span>Estimated Total</span>
              <span>₹{grandTotal.toLocaleString('en-IN')}</span>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Totals shown are only estimates; the final amount is calculated at checkout.
            </p>
          </div>

          <Link
            to="/checkout"
            className="block w-full py-4 bg-[#0A0A0A] text-white text-center text-xs font-bold uppercase tracking-[0.16em] hover:bg-zinc-800 transition-colors"
          >
            Proceed to Checkout
          </Link>
        </aside>
      </div>
    </div>
  );
}
