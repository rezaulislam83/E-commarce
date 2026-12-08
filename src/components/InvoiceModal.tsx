import React from 'react';
import { Printer, X } from 'lucide-react';
import { formatDate, formatNumber, formatPrice, pickLocalized } from '../../shared/commerce';
import type { Order } from '../../shared/types';
import { useApp } from '../context/AppContext';

interface InvoiceModalProps {
  order: Order;
  mode: 'a4' | 'thermal';
  onClose: () => void;
}

export function InvoiceModal({ order, mode, onClose }: InvoiceModalProps) {
  const { lang, dict, settings } = useApp();
  const shopName = settings ? pickLocalized(settings.shopName, lang) : dict.brand.name;
  const shopAddress = settings ? pickLocalized(settings.address, lang) : '';

  const triggerPrint = () => {
    if (mode === 'thermal') {
      document.body.classList.add('print-thermal');
    } else {
      document.body.classList.remove('print-thermal');
    }
    window.print();
    document.body.classList.remove('print-thermal');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={dict.admin.invoiceTitle}
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className={`bg-white rounded-lg shadow-xl w-full ${
          mode === 'thermal' ? 'max-w-[340px]' : 'max-w-2xl'
        } overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E4E6EB] bg-[#F7F7F5] no-print">
          <span className="text-sm font-semibold text-[#141619]">
            {mode === 'thermal' ? dict.admin.printThermal : dict.admin.printA4}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={triggerPrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0F4C3A] text-white text-xs font-semibold rounded cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={dict.product.close}
              className="w-8 h-8 rounded hover:bg-neutral-200 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Content */}
        <div className={mode === 'thermal' ? 'p-4 text-xs space-y-3' : 'p-8 text-sm space-y-6'}>
          <div className={mode === 'thermal' ? 'text-center border-b border-dashed border-neutral-400 pb-3' : 'flex justify-between items-start border-b border-[#E4E6EB] pb-5'}>
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#141619]">{shopName}</h2>
              {shopAddress && <p className="text-xs text-[#525866] mt-0.5">{shopAddress}</p>}
              {settings?.phone && <p className="text-xs text-[#525866] tabular-nums">{settings.phone}</p>}
            </div>
            <div className={mode === 'thermal' ? 'mt-2' : 'text-right'}>
              <p className="font-semibold text-[#141619]">{dict.admin.invoiceTitle}</p>
              <p className="font-mono-num text-xs text-[#0F4C3A] font-semibold mt-0.5">
                {order.orderNumber}
              </p>
              <p className="text-xs text-[#525866]">{formatDate(order.createdAt, lang, true)}</p>
            </div>
          </div>

          <div className={mode === 'thermal' ? 'space-y-1 border-b border-dashed border-neutral-400 pb-3' : 'grid grid-cols-2 gap-4'}>
            <div>
              <p className="text-xs font-semibold text-[#525866]">{dict.admin.billTo}</p>
              <p className="font-semibold text-[#141619] mt-0.5">{order.customerName}</p>
              <p className="tabular-nums text-[#141619]">{order.phone}</p>
              <p className="text-[#525866]">
                {order.address}, {order.district}
              </p>
            </div>
            <div className={mode === 'thermal' ? 'pt-1' : 'text-right'}>
              <p className="text-xs font-semibold text-[#525866]">{dict.checkout.paymentStatus}</p>
              <p className="font-medium text-[#141619] mt-0.5">
                {order.paymentMethod}
                {order.transactionId ? ` (${order.transactionId})` : ''}
              </p>
              <p className="text-xs text-[#525866] mt-1">
                {dict.status[order.status]}
              </p>
            </div>
          </div>

          <table className="w-full text-left tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E6EB] text-xs text-[#525866]">
                <th className="py-2">{dict.admin.item}</th>
                <th className="py-2 text-right">{dict.admin.qty}</th>
                {mode === 'a4' && <th className="py-2 text-right">{dict.admin.unitPrice}</th>}
                <th className="py-2 text-right">{dict.admin.lineTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {order.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-2 pr-2">
                    <p className="font-medium text-[#141619]">{pickLocalized(item.name, lang)}</p>
                    <p className="text-[11px] text-[#525866]">
                      {item.size} / {item.color}
                    </p>
                  </td>
                  <td className="py-2 text-right">{formatNumber(item.quantity, lang)}</td>
                  {mode === 'a4' && (
                    <td className="py-2 text-right">{formatPrice(item.unitPrice, lang)}</td>
                  )}
                  <td className="py-2 text-right font-medium">{formatPrice(item.lineTotal, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="border-t border-[#E4E6EB] pt-3 space-y-1 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[#525866]">{dict.cart.subtotal}</dt>
              <dd>{formatPrice(order.subtotal, lang)}</dd>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <dt>{dict.cart.discount}</dt>
                <dd>−{formatPrice(order.discountAmount, lang)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-[#525866]">{dict.checkout.deliveryCharge}</dt>
              <dd>{order.deliveryCharge === 0 ? dict.checkout.free : formatPrice(order.deliveryCharge, lang)}</dd>
            </div>
            <div className="flex justify-between font-bold text-base pt-2 border-t border-[#E4E6EB]">
              <dt>{dict.checkout.grandTotal}</dt>
              <dd>{formatPrice(order.total, lang)}</dd>
            </div>
          </dl>

          <p className="text-center text-xs text-[#525866] pt-3 border-t border-dashed border-[#E4E6EB]">
            {dict.admin.thankYouNote}
          </p>
        </div>
      </div>
    </div>
  );
}
