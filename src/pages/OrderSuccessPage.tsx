import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { formatDate, formatNumber, formatPrice, pickLocalized } from '../../shared/commerce';
import type { Order } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

export function OrderSuccessPage({ orderNumber }: { orderNumber: string }) {
  const { lang, dict, navigate } = useApp();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderNumber)}`)
      .then((res) => setOrder(res.order))
      .catch(() => setOrder(null))
      .finally(() => setLoading(false));
  }, [orderNumber]);

  if (loading) {
    return <main className="max-w-2xl mx-auto px-4 py-20 text-center text-sm text-[#525866]">...</main>;
  }

  if (!order) {
    return (
      <main className="max-w-2xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-2xl font-semibold">{dict.errors.orderNotFound}</h1>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 px-5 py-2.5 bg-[#0F4C3A] text-white text-sm rounded-md cursor-pointer"
        >
          {dict.errors.backHome}
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="border border-[#E4E6EB] rounded-lg p-6 sm:p-10 bg-white space-y-6">
        <div className="flex items-start gap-4 border-b border-[#E4E6EB] pb-6">
          <CheckCircle2 className="w-8 h-8 text-[#0F4C3A] shrink-0 mt-0.5" />
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141619]">
              {dict.checkout.orderSuccessTitle}
            </h1>
            <p className="mt-1 text-sm text-[#525866]">{dict.checkout.orderSuccessSubtitle}</p>
            <p className="mt-3 text-sm font-semibold font-mono-num text-[#0F4C3A]">
              {dict.product.orderId}: {order.orderNumber}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-[#525866]">{dict.checkout.shippingAddress}</p>
            <p className="mt-1 font-medium text-[#141619]">{order.customerName}</p>
            <p className="text-[#525866]">{order.phone}</p>
            <p className="text-[#525866]">
              {order.address}, {order.district}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#525866]">{dict.checkout.orderDate}</p>
            <p className="mt-1 font-medium text-[#141619]">{formatDate(order.createdAt, lang, true)}</p>
            <p className="mt-2 text-xs text-[#525866]">{dict.checkout.paymentStatus}</p>
            <p className="font-medium text-[#141619]">
              {order.paymentMethod}
              {order.transactionId ? ` (${order.transactionId})` : ''}
            </p>
          </div>
        </div>

        <div className="border-t border-[#E4E6EB] pt-4">
          <ul className="divide-y divide-[#E4E6EB] text-sm">
            {order.items.map((item, idx) => (
              <li key={idx} className="py-3 flex justify-between gap-4">
                <span>
                  {pickLocalized(item.name, lang)} ({item.size}/{item.color}) ×{' '}
                  {formatNumber(item.quantity, lang)}
                </span>
                <span className="font-medium tabular-nums">{formatPrice(item.lineTotal, lang)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 pt-4 border-t border-[#E4E6EB] space-y-1.5 text-sm tabular-nums">
            <div className="flex justify-between text-[#525866]">
              <dt>{dict.cart.subtotal}</dt>
              <dd>{formatPrice(order.subtotal, lang)}</dd>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <dt>{dict.cart.discount}</dt>
                <dd>−{formatPrice(order.discountAmount, lang)}</dd>
              </div>
            )}
            <div className="flex justify-between text-[#525866]">
              <dt>{dict.checkout.deliveryCharge}</dt>
              <dd>{order.deliveryCharge === 0 ? dict.checkout.free : formatPrice(order.deliveryCharge, lang)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#141619] pt-2">
              <dt>{dict.checkout.grandTotal}</dt>
              <dd>{formatPrice(order.total, lang)}</dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap gap-3 pt-4">
          <button
            type="button"
            onClick={() => navigate(`/track?order=${encodeURIComponent(order.orderNumber)}`)}
            className="px-5 py-2.5 bg-[#0F4C3A] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {dict.checkout.trackThisOrder}
          </button>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="px-5 py-2.5 border border-[#E4E6EB] text-[#141619] text-sm font-semibold rounded-md cursor-pointer"
          >
            {dict.cart.continueShopping}
          </button>
        </div>
      </div>
    </main>
  );
}
