import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLoadingState } from '../components/BrandLogo';
import { fetchOrderDetail, formatOrderStatus } from '../lib/checkout';
import type { CustomerOrder } from '../types/store';

interface OrderSuccessLocationState {
  orderNumber?: string;
  total?: number;
}

export function OrderSuccessPage() {
  const { user, authLoading } = useStore();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const state = (location.state as OrderSuccessLocationState | null) || null;
  const orderNumberParam = state?.orderNumber || searchParams.get('order') || '';

  const [order, setOrder] = useState<CustomerOrder | null>(null);
  const [loading, setLoading] = useState(Boolean(orderNumberParam && state?.total === undefined));

  useEffect(() => {
    if (!user || !orderNumberParam) return;
    let cancelled = false;
    setLoading(true);
    fetchOrderDetail(user.id, orderNumberParam)
      .then((found) => {
        if (!cancelled && found) {
          setOrder(found);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user, orderNumberParam]);

  if (authLoading || loading) return <BrandLoadingState label="LOADING ORDER" />;
  if (!user) return <Navigate to="/signin" replace />;

  const displayOrderNumber = order?.orderNumber || orderNumberParam;
  const displayTotal = order?.total ?? state?.total;

  if (!displayOrderNumber) {
    return <Navigate to="/orders" replace />;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14 space-y-8">
      <div className="border border-zinc-200 bg-[#F5F5F5] p-8 sm:p-10 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0A0A0A] mb-2">
              <CheckCircle2 className="h-4 w-4" />
              Order Placed
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight tabular-nums">
              {displayOrderNumber}
            </h1>
          </div>

          {typeof displayTotal === 'number' && (
            <div className="text-left sm:text-right tabular-nums">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Order Total
              </div>
              <div className="font-display text-3xl font-extrabold text-[#0A0A0A]">
                ₹{displayTotal.toLocaleString('en-IN')}
              </div>
            </div>
          )}
        </div>

        <p className="text-sm text-zinc-700 bg-white border border-zinc-200 p-4">
          Thank you for your order. Your Cash on Delivery order <strong>{displayOrderNumber}</strong> has been placed and is currently{' '}
          <strong>{formatOrderStatus(order?.status || 'placed')}</strong>.
        </p>

        {order && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm border-t border-zinc-200 pt-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500 mb-1.5">
                Delivery Address
              </div>
              <p className="font-semibold">{order.shippingAddress.fullName}</p>
              <p className="text-zinc-600">{order.shippingAddress.line1}</p>
              {order.shippingAddress.line2 && (
                <p className="text-zinc-600">{order.shippingAddress.line2}</p>
              )}
              <p className="text-zinc-600">
                {order.shippingAddress.city}, {order.shippingAddress.state} —{' '}
                {order.shippingAddress.pincode}
              </p>
              <p className="text-zinc-600">{order.shippingAddress.phone}</p>
            </div>
            <div className="tabular-nums space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-zinc-500 mb-1.5">
                Payment Summary
              </div>
              <p>
                Method: <strong className="uppercase">{order.paymentMethod}</strong> (
                {order.paymentStatus.toUpperCase()})
              </p>
              <p>Subtotal: ₹{order.subtotal.toLocaleString('en-IN')}</p>
              {order.discountAmount > 0 && (
                <p>Discount: -₹{order.discountAmount.toLocaleString('en-IN')}</p>
              )}
              <p>
                Shipping: {order.shippingFee === 0 ? 'FREE' : `₹${order.shippingFee}`}
              </p>
              <p className="text-base font-bold pt-1">
                Total: ₹{order.total.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to={`/orders/${encodeURIComponent(displayOrderNumber)}`}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] hover:bg-zinc-800 transition-colors"
          >
            <Package className="h-4 w-4" />
            View Order Details
          </Link>
          <Link
            to="/orders"
            className="px-6 py-3 border border-[#0A0A0A] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#0A0A0A] hover:text-white transition-colors"
          >
            My Orders
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 px-6 py-3 text-xs font-bold uppercase tracking-[0.14em] text-zinc-600 hover:text-[#0A0A0A]"
          >
            Continue Shopping
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
