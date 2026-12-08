import React, { useCallback, useEffect, useState } from 'react';
import { formatDate, formatNumber, formatPrice, pickLocalized } from '../../../shared/commerce';
import type { ActivityLog, BilingualText, StoreSettings } from '../../../shared/types';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';

// ---------- Sales Reports ----------
interface ReportPayload {
  byDate: { date: string; orders: number; revenue: number }[];
  byProduct: { productId: string; sku: string; name: BilingualText; units: number; revenue: number }[];
  totals: { orders: number; revenue: number };
}

export function AdminReportsTab() {
  const { lang, dict } = useApp();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [report, setReport] = useState<ReportPayload | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    const res = await apiRequest<ReportPayload>(`/api/admin/reports?${params.toString()}`, { admin: true });
    setReport(res);
  }, [from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 bg-white border border-[#E4E6EB] rounded-lg p-5">
        <div>
          <label className="block text-xs font-medium mb-1">{dict.admin.dateFrom}</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">{dict.admin.dateTo}</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
        </div>
        {report && (
          <div className="ml-auto text-right tabular-nums">
            <p className="text-xs text-[#525866]">{dict.admin.revenue}</p>
            <p className="text-xl font-semibold text-[#0F4C3A]">
              {formatPrice(report.totals.revenue, lang)} ({formatNumber(report.totals.orders, lang)})
            </p>
          </div>
        )}
      </div>

      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-[#E4E6EB] rounded-lg p-5">
            <h3 className="text-sm font-semibold mb-4">{dict.admin.reportByDate}</h3>
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E4E6EB] text-[#525866]">
                  <th className="py-2">{dict.checkout.orderDate}</th>
                  <th className="py-2 text-right">{dict.admin.ordersCount}</th>
                  <th className="py-2 text-right">{dict.admin.revenue}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {report.byDate.map((row) => (
                  <tr key={row.date}>
                    <td className="py-2.5">{formatDate(row.date, lang)}</td>
                    <td className="py-2.5 text-right">{formatNumber(row.orders, lang)}</td>
                    <td className="py-2.5 text-right font-semibold">{formatPrice(row.revenue, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-[#E4E6EB] rounded-lg p-5">
            <h3 className="text-sm font-semibold mb-4">{dict.admin.reportByProduct}</h3>
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[#E4E6EB] text-[#525866]">
                  <th className="py-2">{dict.admin.item}</th>
                  <th className="py-2 text-right">{dict.admin.unitsSold}</th>
                  <th className="py-2 text-right">{dict.admin.revenue}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {report.byProduct.map((row) => (
                  <tr key={row.productId}>
                    <td className="py-2.5 pr-2 font-medium">{pickLocalized(row.name, lang)}</td>
                    <td className="py-2.5 text-right">{formatNumber(row.units, lang)}</td>
                    <td className="py-2.5 text-right font-semibold">{formatPrice(row.revenue, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- Store Settings & Password ----------
export function AdminSettingsTab() {
  const { dict, refreshBootstrap, showToast } = useApp();
  const [form, setForm] = useState<StoreSettings | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    apiRequest<{ settings: StoreSettings }>('/api/admin/settings', { admin: true })
      .then((res) => setForm(res.settings))
      .catch((err) => showToast((err as Error).message));
  }, [showToast]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    try {
      const res = await apiRequest<{ settings: StoreSettings; message: string }>('/api/admin/settings', {
        method: 'PUT',
        admin: true,
        body: JSON.stringify(form),
      });
      setForm(res.settings);
      await refreshBootstrap();
      showToast(res.message);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/api/admin/auth/password', {
        method: 'POST',
        admin: true,
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast(res.message);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  if (!form) return <div className="py-10 text-sm text-[#525866]">...</div>;

  return (
    <div className="space-y-8">
      <form onSubmit={handleSaveSettings} className="bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#141619]">{dict.admin.storeSettings}</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.shopNameBn}</label>
            <input
              value={form.shopName.bn}
              onChange={(e) => setForm({ ...form, shopName: { ...form.shopName, bn: e.target.value } })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.shopNameEn}</label>
            <input
              value={form.shopName.en}
              onChange={(e) => setForm({ ...form, shopName: { ...form.shopName, en: e.target.value } })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.shopPhone}</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.whatsappNumber}</label>
            <input
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.bkashNumber}</label>
            <input
              value={form.bkashNumber}
              onChange={(e) => setForm({ ...form, bkashNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.nagadNumber}</label>
            <input
              value={form.nagadNumber}
              onChange={(e) => setForm({ ...form, nagadNumber: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.deliveryInsideDhaka}</label>
            <input
              type="number"
              min={0}
              value={form.deliveryInsideDhaka}
              onChange={(e) => setForm({ ...form, deliveryInsideDhaka: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.deliveryOutsideDhaka}</label>
            <input
              type="number"
              min={0}
              value={form.deliveryOutsideDhaka}
              onChange={(e) => setForm({ ...form, deliveryOutsideDhaka: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.freeDeliveryThreshold}</label>
            <input
              type="number"
              min={0}
              value={form.freeDeliveryThreshold}
              onChange={(e) => setForm({ ...form, freeDeliveryThreshold: Number(e.target.value) })}
              className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">{dict.admin.defaultLang}</label>
            <select
              value={form.defaultLang}
              onChange={(e) => setForm({ ...form, defaultLang: e.target.value === 'en' ? 'en' : 'bn' })}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
            >
              <option value="bn">বাংলা (bn)</option>
              <option value="en">English (en)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-[#0F4C3A] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          {dict.admin.save}
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-4 max-w-lg">
        <h2 className="text-sm font-semibold text-[#141619]">{dict.admin.changePassword}</h2>
        <input
          type="password"
          required
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder={dict.admin.currentPassword}
          className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
        />
        <input
          type="password"
          required
          minLength={6}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder={dict.admin.newPassword}
          className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
        />
        <button
          type="submit"
          className="px-5 py-2 bg-[#141619] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          {dict.admin.updatePassword}
        </button>
      </form>
    </div>
  );
}

// ---------- Activity Logs ----------
export function AdminActivityLogsTab() {
  const { lang, dict } = useApp();
  const [logs, setLogs] = useState<ActivityLog[]>([]);

  useEffect(() => {
    apiRequest<{ logs: ActivityLog[] }>('/api/admin/activity-logs', { admin: true })
      .then((res) => setLogs(res.logs))
      .catch((err) => console.error(err));
  }, []);

  return (
    <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
      <table className="w-full text-left text-xs tabular-nums">
        <thead>
          <tr className="border-b border-[#E4E6EB] bg-[#F7F7F5] text-[#525866]">
            <th className="py-3 px-4">{dict.admin.timestamp}</th>
            <th className="py-3 px-4">{dict.admin.actor}</th>
            <th className="py-3 px-4">{dict.admin.action}</th>
            <th className="py-3 px-4">{dict.admin.details}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E4E6EB]">
          {logs.map((log) => (
            <tr key={log.id}>
              <td className="py-2.5 px-4 text-[#525866] whitespace-nowrap">
                {formatDate(log.createdAt, lang, true)}
              </td>
              <td className="py-2.5 px-4 font-medium">{log.actor}</td>
              <td className="py-2.5 px-4 font-mono-num text-[#0F4C3A]">{log.action}</td>
              <td className="py-2.5 px-4 text-[#525866]">
                {log.entityType} ({log.entityId}) — {log.details}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
