import React, { useCallback, useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { formatDate, formatNumber, formatPrice, pickLocalized } from '../../../shared/commerce';
import type { Order, OrderStatus } from '../../../shared/types';
import { useApp } from '../../context/AppContext';
import { apiRequest, getAdminAuthToken } from '../../lib/api';
import { InvoiceModal } from '../InvoiceModal';

export function AdminOrdersTab() {
  const { lang, dict, showToast } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [search, setSearch] = useState('');

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [printState, setPrintState] = useState<{ order: Order; mode: 'a4' | 'thermal' } | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter) params.set('status', statusFilter);
    if (paymentFilter) params.set('paymentMethod', paymentFilter);
    if (dateFilter) {
      params.set('from', dateFilter);
      params.set('to', dateFilter);
    }
    if (search.trim()) params.set('search', search.trim());
    try {
      const res = await apiRequest<{ orders: Order[] }>(`/api/admin/orders?${params.toString()}`, {
        admin: true,
      });
      setOrders(res.orders);
      setSelectedOrder((prev) =>
        prev ? res.orders.find((o) => o.id === prev.id) ?? null : null
      );
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, paymentFilter, dateFilter, search, showToast]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    try {
      const res = await apiRequest<{ order: Order }>(`/api/admin/orders/${order.id}/status`, {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({
          status: nextStatus,
          rejectReason: nextStatus === 'Rejected' || nextStatus === 'Cancelled' ? rejectReason : '',
        }),
      });
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)));
      setSelectedOrder(res.order);
      setRejectReason('');
      showToast(`${order.orderNumber}: ${dict.status[nextStatus]}`);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedOrder) return;
    try {
      const res = await apiRequest<{ order: Order }>(`/api/admin/orders/${selectedOrder.id}/note`, {
        method: 'PATCH',
        admin: true,
        body: JSON.stringify({ adminNote: noteInput }),
      });
      setOrders((prev) => prev.map((o) => (o.id === res.order.id ? res.order : o)));
      setSelectedOrder(res.order);
      showToast(dict.admin.savedSuccess);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = getAdminAuthToken();
      const res = await fetch('/api/admin/orders/export/csv', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taatghor-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const statusColor = (st: OrderStatus) => {
    if (st === 'Delivered') return 'text-[#15803D]';
    if (st === 'Pending') return 'text-[#B45309]';
    if (st === 'Rejected' || st === 'Cancelled') return 'text-[#B91C1C]';
    return 'text-[#0F4C3A]';
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.admin.searchOrders}
            aria-label={dict.admin.searchOrders}
            className="px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md w-60"
          />
          <select
            aria-label={dict.admin.filterStatus}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
          >
            <option value="">{dict.admin.filterStatus}: {dict.admin.all}</option>
            {(['Pending', 'Approved', 'Shipped', 'Delivered', 'Rejected', 'Cancelled'] as OrderStatus[]).map((s) => (
              <option key={s} value={s}>
                {dict.status[s]}
              </option>
            ))}
          </select>
          <select
            aria-label={dict.admin.filterPayment}
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
          >
            <option value="">{dict.admin.filterPayment}: {dict.admin.all}</option>
            <option value="COD">COD</option>
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
          </select>
          <input
            type="date"
            aria-label={dict.checkout.orderDate}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
          />
        </div>

        <button
          type="button"
          onClick={() => void handleExportCsv()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-[#141619] text-[#141619] hover:bg-[#141619] hover:text-white rounded-md transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{dict.admin.exportCsv}</span>
        </button>
      </div>

      {/* Table + Detail Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs tabular-nums">
            <thead>
              <tr className="border-b border-[#E4E6EB] bg-[#F7F7F5] text-[#525866]">
                <th className="py-3 px-4">{dict.product.orderId}</th>
                <th className="py-3 px-4">{dict.checkout.fullName}</th>
                <th className="py-3 px-4">{dict.checkout.paymentMethod}</th>
                <th className="py-3 px-4 text-right">{dict.admin.lineTotal}</th>
                <th className="py-3 px-4">{dict.admin.filterStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E6EB]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#525866]">
                    ...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#525866]">
                    {dict.errors.orderNotFound}
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr
                    key={ord.id}
                    onClick={() => {
                      setSelectedOrder(ord);
                      setNoteInput(ord.adminNote || '');
                      setRejectReason(ord.rejectReason || '');
                    }}
                    className={`cursor-pointer hover:bg-[#F7F7F5] ${
                      selectedOrder?.id === ord.id ? 'bg-[#F7F7F5]' : ''
                    }`}
                  >
                    <td className="py-3 px-4 font-mono-num font-semibold text-[#141619]">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(ord);
                          setNoteInput(ord.adminNote || '');
                        }}
                        className="hover:underline text-left cursor-pointer"
                      >
                        {ord.orderNumber}
                      </button>
                      <span className="block text-[11px] font-normal text-[#525866]">
                        {formatDate(ord.createdAt, lang)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-[#141619]">{ord.customerName}</p>
                      <p className="text-[#525866]">{ord.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-[#525866]">
                      {ord.paymentMethod}
                      {ord.transactionId && (
                        <span className="block font-mono-num text-[11px]">{ord.transactionId}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#141619]">
                      {formatPrice(ord.total, lang)}
                    </td>
                    <td className={`py-3 px-4 font-semibold ${statusColor(ord.status)}`}>
                      {dict.status[ord.status]}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Selected Order Management Panel */}
        <aside className="xl:col-span-5 bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-5">
          {!selectedOrder ? (
            <p className="text-sm text-[#525866] py-10 text-center">{dict.admin.orderDetails}</p>
          ) : (
            <>
              <div className="flex items-start justify-between border-b border-[#E4E6EB] pb-4">
                <div>
                  <h3 className="font-mono-num text-base font-semibold text-[#141619]">
                    {selectedOrder.orderNumber}
                  </h3>
                  <p className="text-xs text-[#525866]">
                    {selectedOrder.customerName} · {selectedOrder.phone}
                  </p>
                  <p className="text-xs text-[#525866] mt-0.5">
                    {selectedOrder.address}, {selectedOrder.district}
                  </p>
                </div>
                <span className={`text-xs font-semibold ${statusColor(selectedOrder.status)}`}>
                  {dict.status[selectedOrder.status]}
                </span>
              </div>

              <ul className="divide-y divide-[#E4E6EB] text-xs">
                {selectedOrder.items.map((item, idx) => (
                  <li key={idx} className="py-2 flex justify-between gap-2">
                    <span>
                      {pickLocalized(item.name, lang)} ({item.size}/{item.color}) ×{' '}
                      {formatNumber(item.quantity, lang)}
                    </span>
                    <span className="font-medium tabular-nums">{formatPrice(item.lineTotal, lang)}</span>
                  </li>
                ))}
              </ul>

              {/* Status Actions */}
              <div className="space-y-3 border-t border-[#E4E6EB] pt-4">
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(selectedOrder, 'Approved')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#0F4C3A] text-white rounded-md cursor-pointer"
                    >
                      {dict.admin.approve}
                    </button>
                  )}
                  {selectedOrder.status === 'Approved' && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(selectedOrder, 'Shipped')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#0F4C3A] text-white rounded-md cursor-pointer"
                    >
                      {dict.admin.ship}
                    </button>
                  )}
                  {(selectedOrder.status === 'Approved' || selectedOrder.status === 'Shipped') && (
                    <button
                      type="button"
                      onClick={() => void handleStatusChange(selectedOrder, 'Delivered')}
                      className="px-3.5 py-2 text-xs font-semibold bg-[#15803D] text-white rounded-md cursor-pointer"
                    >
                      {dict.admin.deliver}
                    </button>
                  )}
                </div>

                {(selectedOrder.status === 'Pending' ||
                  selectedOrder.status === 'Approved' ||
                  selectedOrder.status === 'Shipped') && (
                  <div className="space-y-2 pt-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder={dict.admin.rejectReasonPrompt}
                      className="w-full px-3 py-2 text-xs border border-[#E4E6EB] rounded-md"
                    />
                    <div className="flex gap-2">
                      {selectedOrder.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => void handleStatusChange(selectedOrder, 'Rejected')}
                          className="px-3 py-1.5 text-xs font-semibold border border-[#B91C1C] text-[#B91C1C] rounded-md cursor-pointer"
                        >
                          {dict.admin.reject}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleStatusChange(selectedOrder, 'Cancelled')}
                        className="px-3 py-1.5 text-xs font-semibold border border-neutral-400 text-[#141619] rounded-md cursor-pointer"
                      >
                        {dict.admin.cancel}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Admin Note */}
              <div className="space-y-2 border-t border-[#E4E6EB] pt-4">
                <label htmlFor="ord-admin-note" className="block text-xs font-semibold text-[#141619]">
                  {dict.admin.adminNote}
                </label>
                <div className="flex gap-2">
                  <input
                    id="ord-admin-note"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs border border-[#E4E6EB] rounded-md"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveNote()}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#141619] text-white rounded-md cursor-pointer"
                  >
                    {dict.admin.saveNote}
                  </button>
                </div>
              </div>

              {/* Print Invoice Buttons */}
              <div className="flex flex-wrap gap-2 border-t border-[#E4E6EB] pt-4">
                <button
                  type="button"
                  onClick={() => setPrintState({ order: selectedOrder, mode: 'a4' })}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#E4E6EB] hover:bg-[#F7F7F5] rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{dict.admin.printA4}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintState({ order: selectedOrder, mode: 'thermal' })}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-[#E4E6EB] hover:bg-[#F7F7F5] rounded-md cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{dict.admin.printThermal}</span>
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      {printState && (
        <InvoiceModal
          order={printState.order}
          mode={printState.mode}
          onClose={() => setPrintState(null)}
        />
      )}
    </div>
  );
}
