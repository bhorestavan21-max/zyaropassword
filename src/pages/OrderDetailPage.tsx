import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, MapPin, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLoadingState } from '../components/BrandLogo';
import { fetchOrderDetail, formatOrderStatus } from '../lib/checkout';
import type { CustomerOrder } from '../types/store';

export function OrderDetailPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const { user, authLoading } = useStore();
  const location = useLocation();

  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!user || !orderNumber) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOrderDetail(user.id, decodeURIComponent(orderNumber));
      setOrder(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load order details.');
    } finally {
      setLoading(false);
    }
  }, [user, orderNumber]);

  useEffect(() => {
    if (user && orderNumber) {
      loadOrder();
    }
  }, [user, orderNumber, loadOrder]);

  if (authLoading) return <BrandLoadingState label="LOADING ORDER" />;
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

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
        <div className="h-10 w-72 bg-zinc-200 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 h-72 bg-zinc-200 animate-pulse" />
          <div className="lg:col-span-5 h-72 bg-zinc-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-extrabold uppercase">Unable to Load Order</h1>
        <p className="text-sm text-zinc-600">{error}</p>
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={loadOrder}
            className="px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
          >
            Try Again
          </button>
          <Link to="/orders" className="text-xs font-bold uppercase tracking-[0.14em] underline">
            Back to Orders
          </Link>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-extrabold uppercase">Order Not Found</h1>
        <Link to="/orders" className="text-xs font-bold uppercase tracking-[0.14em] underline">
          Return to My Orders
        </Link>
      </div>
    );
  }

  const timelineEntries =
    order.history && order.history.length > 0
      ? order.history
      : [
          {
            id: `${order.id}-current`,
            orderId: order.id,
            status: order.status,
            note: null,
            createdAt: order.placedAt,
          },
        ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="border-b border-zinc-200 pb-6 space-y-3">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 hover:text-[#0A0A0A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Orders
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1 tabular-nums">
              Placed on {new Date(order.placedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight tabular-nums">
              Order {order.orderNumber}
            </h1>
          </div>
          <span className="self-start sm:self-auto px-4 py-2 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em]">
            {formatOrderStatus(order.status)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Items & Status Timeline */}
        <div className="lg:col-span-7 space-y-10">
          {/* Status Timeline */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Order Status Timeline
            </h2>
            <div className="border border-zinc-200 bg-[#F5F5F5] p-6 space-y-5">
              {timelineEntries.map((entry, idx) => {
                const isLast = idx === timelineEntries.length - 1;
                return (
                  <div key={entry.id} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`h-6 w-6 flex items-center justify-center border ${
                          isLast
                            ? 'bg-[#0A0A0A] border-[#0A0A0A] text-white'
                            : 'bg-white border-[#0A0A0A] text-[#0A0A0A]'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </div>
                      {!isLast && <div className="w-px flex-1 bg-zinc-300 my-1" />}
                    </div>
                    <div className="pb-4 last:pb-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#0A0A0A]">
                          {formatOrderStatus(entry.status)}
                        </span>
                        <span className="text-xs text-zinc-500 tabular-nums">
                          {new Date(entry.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="text-xs text-zinc-600 mt-1">{entry.note}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Items Ordered */}
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight flex items-center gap-2">
              <Package className="h-5 w-5" />
              Items ({order.items.length})
            </h2>
            <div className="border border-zinc-200 divide-y divide-zinc-200">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="p-5 flex items-start justify-between gap-4 text-sm tabular-nums"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-[#0A0A0A]">{item.productName}</div>
                    <div className="text-xs text-zinc-600">
                      Size: {item.size} · Colour: {item.colour} · Qty: {item.quantity}
                    </div>
                    <div className="text-xs text-zinc-500">
                      Unit Price: ₹{item.unitPrice.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="font-bold text-[#0A0A0A]">
                    ₹{item.lineTotal.toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Shipping Address & Payment Summary */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="border border-zinc-200 bg-[#F5F5F5] p-6 space-y-4">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              Shipping Address
            </h2>
            <div className="text-sm space-y-1 text-zinc-700">
              <p className="font-bold text-[#0A0A0A]">{order.shippingAddress.fullName}</p>
              <p>{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && <p>{order.shippingAddress.line2}</p>}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state} —{' '}
                {order.shippingAddress.pincode}
              </p>
              <p className="text-zinc-500 text-xs pt-1">{order.shippingAddress.phone}</p>
            </div>
          </div>

          <div className="border border-zinc-200 bg-[#F5F5F5] p-6 space-y-3 text-sm tabular-nums">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight mb-2">
              Payment Summary
            </h2>
            <div className="flex justify-between text-zinc-700">
              <span>Payment Method</span>
              <span className="font-semibold uppercase">{order.paymentMethod}</span>
            </div>
            <div className="flex justify-between text-zinc-700">
              <span>Payment Status</span>
              <span className="font-semibold uppercase">{order.paymentStatus}</span>
            </div>
            <div className="border-t border-zinc-200 pt-3 flex justify-between text-zinc-700">
              <span>Subtotal</span>
              <span>₹{order.subtotal.toLocaleString('en-IN')}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#0A0A0A] font-medium">
                <span>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                <span>-₹{order.discountAmount.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-700">
              <span>Shipping</span>
              <span>{order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee}`}</span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#0A0A0A] border-t border-zinc-300 pt-3">
              <span>Total</span>
              <span>₹{order.total.toLocaleString('en-IN')}</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
