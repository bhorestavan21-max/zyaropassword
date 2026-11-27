import React, { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLoadingState } from '../components/BrandLogo';
import { fetchUserOrders, formatOrderStatus } from '../lib/checkout';
import type { CustomerOrder } from '../types/store';

export function OrdersPage() {
  const { user, authLoading } = useStore();
  const location = useLocation();

  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const list = await fetchUserOrders(user.id);
      setOrders(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadOrders();
    }
  }, [user, loadOrders]);

  if (authLoading) return <BrandLoadingState label="LOADING ORDERS" />;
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

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="border-b border-zinc-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1">
            {user.email}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            My Orders
          </h1>
        </div>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] underline"
        >
          Continue Shopping
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <section className="space-y-6">
        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-40 bg-zinc-100 border border-zinc-200 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="p-8 border border-[#DC2626] bg-red-50 space-y-3">
            <p className="text-sm font-medium text-[#DC2626]">{error}</p>
            <button
              type="button"
              onClick={loadOrders}
              className="px-5 py-2.5 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-10 border border-zinc-200 bg-[#F5F5F5] text-center space-y-4">
            <Package className="h-8 w-8 mx-auto text-zinc-400" />
            <p className="text-sm text-zinc-600">
              No orders placed under {user.email} yet.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0A0A0A] text-white text-xs font-bold uppercase tracking-[0.14em]"
            >
              Explore Collection
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="p-6 border border-zinc-200 space-y-4 hover:border-zinc-400 transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-500 tabular-nums">
                      {ord.orderNumber} ·{' '}
                      {new Date(ord.placedAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                      <span className="px-2.5 py-1 bg-[#0A0A0A] text-white font-bold uppercase tracking-[0.12em] text-[11px]">
                        {formatOrderStatus(ord.status)}
                      </span>
                      <span className="uppercase font-medium">
                        {ord.paymentMethod} ({ord.paymentStatus})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="text-lg font-bold text-[#0A0A0A]">
                      ₹{ord.total.toLocaleString('en-IN')}
                    </span>
                    <Link
                      to={`/orders/${encodeURIComponent(ord.orderNumber)}`}
                      className="px-4 py-2 border border-[#0A0A0A] text-xs font-bold uppercase tracking-[0.14em] hover:bg-[#0A0A0A] hover:text-white transition-colors"
                    >
                      View Details
                    </Link>
                  </div>
                </div>

                {ord.items.length > 0 && (
                  <div className="space-y-1.5 text-sm tabular-nums">
                    {ord.items.map((item) => (
                      <div key={item.id} className="flex justify-between gap-4 text-zinc-700">
                        <span>
                          {item.productName} ({item.size}, {item.colour}) × {item.quantity}
                        </span>
                        <span className="font-semibold text-[#0A0A0A]">
                          ₹{item.unitPrice.toLocaleString('en-IN')} each
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
