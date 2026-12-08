import React, { useState } from 'react';
import {
  calculateDeliveryCharge,
  formatNumber,
  formatPrice,
  isValidBdPhone,
  pickLocalized,
} from '../../shared/commerce';
import type { DeliveryZone, Order, PaymentMethod } from '../../shared/types';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

const BD_DISTRICTS = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Cumilla',
  'Narayanganj',
  'Gazipur',
  'Bogura',
];

export function CheckoutPage() {
  const { lang, dict, settings, cart, refreshCart, navigate } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('inside_dhaka');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [transactionId, setTransactionId] = useState('');
  const [senderNumber, setSenderNumber] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (cart.items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#141619]">
          {dict.cart.emptyTitle}
        </h1>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-6 px-6 py-2.5 bg-[#0F4C3A] text-white text-sm font-semibold rounded-md cursor-pointer"
        >
          {dict.cart.continueShopping}
        </button>
      </main>
    );
  }

  const deliveryCharge = settings
    ? calculateDeliveryCharge(deliveryZone, cart.estimatedTotal, settings)
    : deliveryZone === 'inside_dhaka'
      ? 70
      : 130;
  const grandTotal = cart.estimatedTotal + deliveryCharge;

  const handleDistrictChange = (val: string) => {
    setDistrict(val);
    setDeliveryZone(val === 'Dhaka' ? 'inside_dhaka' : 'outside_dhaka');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim() || !address.trim()) {
      setError(dict.errors.requiredField);
      return;
    }
    if (!isValidBdPhone(phone)) {
      setError(dict.errors.invalidPhone);
      return;
    }
    if (paymentMethod !== 'COD' && (!transactionId.trim() || !isValidBdPhone(senderNumber))) {
      setError(dict.errors.trxRequired);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ order: Order }>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          phone,
          address,
          district,
          deliveryZone,
          note,
          paymentMethod,
          transactionId,
          senderNumber,
        }),
      });
      await refreshCart();
      navigate(`/order-success/${res.order.orderNumber}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-editorial text-3xl font-semibold text-[#141619] pb-6 border-b border-[#E4E6EB]">
        {dict.checkout.title}
      </h1>

      <form onSubmit={handleSubmit} noValidate className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Customer & Payment Fields */}
        <div className="lg:col-span-7 space-y-8">
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-[#141619]">{dict.checkout.customerInfo}</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs font-medium text-[#141619] mb-1.5">
                  {dict.checkout.fullName} *
                </label>
                <input
                  id="chk-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={dict.checkout.fullNamePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-medium text-[#141619] mb-1.5">
                  {dict.checkout.phone} *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={dict.checkout.phonePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
                />
              </div>
            </div>

            <div>
              <label htmlFor="chk-address" className="block text-xs font-medium text-[#141619] mb-1.5">
                {dict.checkout.address} *
              </label>
              <input
                id="chk-address"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={dict.checkout.addressPlaceholder}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-district" className="block text-xs font-medium text-[#141619] mb-1.5">
                  {dict.checkout.district}
                </label>
                <select
                  id="chk-district"
                  value={district}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E4E6EB] rounded-md"
                >
                  {BD_DISTRICTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#141619] mb-1.5">
                  {dict.checkout.deliveryCharge}
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('inside_dhaka')}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      deliveryZone === 'inside_dhaka'
                        ? 'border-[#0F4C3A] bg-[#0F4C3A] text-white'
                        : 'border-[#E4E6EB] text-[#141619]'
                    }`}
                  >
                    {dict.checkout.dhakaInside}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('outside_dhaka')}
                    className={`py-2.5 px-3 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${
                      deliveryZone === 'outside_dhaka'
                        ? 'border-[#0F4C3A] bg-[#0F4C3A] text-white'
                        : 'border-[#E4E6EB] text-[#141619]'
                    }`}
                  >
                    {dict.checkout.dhakaOutside}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="chk-note" className="block text-xs font-medium text-[#141619] mb-1.5">
                {dict.checkout.note}
              </label>
              <textarea
                id="chk-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={dict.checkout.notePlaceholder}
                className="w-full px-3.5 py-2.5 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>
          </section>

          {/* Payment Selection */}
          <section className="space-y-4 pt-6 border-t border-[#E4E6EB]">
            <h2 className="text-base font-semibold text-[#141619]">{dict.checkout.paymentMethod}</h2>

            <div className="space-y-2.5">
              {(
                [
                  { id: 'COD', label: dict.checkout.cod },
                  { id: 'bKash', label: dict.checkout.bkash },
                  { id: 'Nagad', label: dict.checkout.nagad },
                ] as const
              ).map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center gap-3 p-3.5 rounded-md border cursor-pointer ${
                    paymentMethod === opt.id
                      ? 'border-[#0F4C3A] bg-[#F7F7F5]'
                      : 'border-[#E4E6EB] bg-white'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={opt.id}
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="accent-[#0F4C3A]"
                  />
                  <span className="text-sm font-medium text-[#141619]">{opt.label}</span>
                </label>
              ))}
            </div>

            {paymentMethod !== 'COD' && (
              <div className="p-4 bg-[#F7F7F5] border border-[#E4E6EB] rounded-md space-y-3">
                <p className="text-xs text-[#525866]">{dict.checkout.sendMoneyInstruction}</p>
                <p className="text-base font-semibold font-mono-num text-[#0F4C3A]">
                  {paymentMethod === 'bKash'
                    ? settings?.bkashNumber || '01711-000888'
                    : settings?.nagadNumber || '01811-000888'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="chk-trx" className="block text-xs font-medium text-[#141619] mb-1">
                      {dict.checkout.trxId} *
                    </label>
                    <input
                      id="chk-trx"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="e.g. BKS892310A"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-sender" className="block text-xs font-medium text-[#141619] mb-1">
                      {dict.checkout.senderNumber} *
                    </label>
                    <input
                      id="chk-sender"
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
                    />
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Summary Panel */}
        <aside className="lg:col-span-5 bg-[#F7F7F5] border border-[#E4E6EB] rounded-lg p-6 space-y-5 self-start">
          <h2 className="text-base font-semibold text-[#141619]">{dict.checkout.orderSummary}</h2>

          <ul className="divide-y divide-[#E4E6EB] text-sm">
            {cart.items.map((item) => (
              <li
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-3 flex justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-[#141619]">{pickLocalized(item.product.name, lang)}</p>
                  <p className="text-xs text-[#525866] tabular-nums">
                    {item.size} / {item.color} × {formatNumber(item.quantity, lang)}
                  </p>
                </div>
                <span className="font-medium tabular-nums shrink-0">
                  {formatPrice(item.lineTotal, lang)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-2 text-sm border-t border-[#E4E6EB] pt-4 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[#525866]">{dict.cart.subtotal}</dt>
              <dd>{formatPrice(cart.subtotal, lang)}</dd>
            </div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <dt>
                  {dict.cart.discount} ({cart.couponCode})
                </dt>
                <dd>−{formatPrice(cart.discountAmount, lang)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#525866]">{dict.checkout.deliveryCharge}</dt>
              <dd>{deliveryCharge === 0 ? dict.checkout.free : formatPrice(deliveryCharge, lang)}</dd>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#141619] pt-3 border-t border-[#E4E6EB]">
              <dt>{dict.checkout.grandTotal}</dt>
              <dd>{formatPrice(grandTotal, lang)}</dd>
            </div>
          </dl>

          {error && (
            <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded text-xs text-[#B91C1C]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-50 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            {submitting ? dict.checkout.placingOrder : dict.checkout.placeOrder}
          </button>
        </aside>
      </form>
    </main>
  );
}
