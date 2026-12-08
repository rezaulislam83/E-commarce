import React, { useMemo, useState } from 'react';
import { formatDate, formatNumber, formatPrice, pickLocalized } from '../../shared/commerce';
import type { Order, OrderStatus } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

const TIMELINE_STEPS: OrderStatus[] = ['Pending', 'Approved', 'Shipped', 'Delivered'];

export function TrackOrderPage() {
  const { lang, dict, route } = useApp();
  const initialOrder = useMemo(() => {
    const q = route.includes('?') ? route.slice(route.indexOf('?')) : '';
    return new URLSearchParams(q).get('order') || '';
  }, [route]);

  const [orderNumber, setOrderNumber] = useState(initialOrder);
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setOrder(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders/track', {
        method: 'POST',
        body: JSON.stringify({ orderNumber, phone }),
      });
      setOrder(res.order);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const activeIdx = order ? TIMELINE_STEPS.indexOf(order.status) : -1;
  const isTerminalFail = order?.status === 'Rejected' || order?.status === 'Cancelled';

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="space-y-2 pb-6 border-b border-[#E4E6EB]">
        <h1 className="font-editorial text-3xl font-semibold text-[#141619]">{dict.track.title}</h1>
        <p className="text-sm text-[#525866]">{dict.track.subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 bg-[#F7F7F5] border border-[#E4E6EB] rounded-lg p-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="trk-order" className="block text-xs font-medium text-[#141619] mb-1.5">
            {dict.track.orderIdLabel}
          </label>
          <input
            id="trk-order"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder={dict.track.orderIdPlaceholder}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E6EB] rounded-md"
          />
        </div>
        <div className="sm:col-span-4">
          <label htmlFor="trk-phone" className="block text-xs font-medium text-[#141619] mb-1.5">
            {dict.track.phoneLabel}
          </label>
          <input
            id="trk-phone"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={dict.track.phonePlaceholder}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E6EB] rounded-md"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {dict.track.searchButton}
          </button>
        </div>
        <p className="sm:col-span-12 text-xs text-[#525866]">{dict.track.demoHint}</p>
      </form>

      {error && (
        <div role="alert" className="mt-6 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {order && (
        <section className="mt-8 border border-[#E4E6EB] rounded-lg p-6 bg-white space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E6EB] pb-4">
            <div>
              <p className="font-mono-num text-base font-semibold text-[#141619]">{order.orderNumber}</p>
              <p className="text-xs text-[#525866]">{formatDate(order.createdAt, lang, true)}</p>
            </div>
            <span
              className={`text-sm font-semibold ${
                isTerminalFail ? 'text-[#B91C1C]' : 'text-[#0F4C3A]'
              }`}
            >
              {dict.status[order.status]}
            </span>
          </div>

          {isTerminalFail ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md text-sm text-[#B91C1C]">
              <p className="font-semibold">{dict.status[order.status]}</p>
              {order.rejectReason && (
                <p className="mt-1 text-xs">
                  {dict.track.rejectedReason}: {order.rejectReason}
                </p>
              )}
            </div>
          ) : (
            <div>
              <h2 className="text-xs font-semibold text-[#525866] mb-4">{dict.track.statusTitle}</h2>
              <ol className="grid grid-cols-4 gap-2">
                {TIMELINE_STEPS.map((step, idx) => {
                  const reached = idx <= activeIdx;
                  return (
                    <li key={step} className="space-y-2">
                      <div
                        className={`h-1.5 rounded-full ${
                          reached ? 'bg-[#0F4C3A]' : 'bg-[#E4E6EB]'
                        }`}
                      />
                      <p
                        className={`text-xs font-medium ${
                          reached ? 'text-[#141619]' : 'text-[#525866]'
                        }`}
                      >
                        {dict.status[step]}
                      </p>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}

          <div className="border-t border-[#E4E6EB] pt-4">
            <h3 className="text-xs font-semibold text-[#525866] mb-3">{dict.track.itemsTitle}</h3>
            <ul className="divide-y divide-[#E4E6EB] text-sm">
              {order.items.map((item, idx) => (
                <li key={idx} className="py-2.5 flex justify-between gap-4">
                  <span>
                    {pickLocalized(item.name, lang)} ({item.size}/{item.color}) ×{' '}
                    {formatNumber(item.quantity, lang)}
                  </span>
                  <span className="font-medium tabular-nums">{formatPrice(item.lineTotal, lang)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 pt-3 border-t border-[#E4E6EB] flex justify-between font-semibold text-sm tabular-nums">
              <span>{dict.checkout.grandTotal}</span>
              <span>{formatPrice(order.total, lang)}</span>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
