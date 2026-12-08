import React, { useEffect, useState } from 'react';
import { formatNumber, formatPrice, pickLocalized } from '../../../shared/commerce';
import type { BilingualText, Order } from '../../../shared/types';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';
import { SalesChart } from '../SalesChart';

interface DashboardPayload {
  metrics: {
    todayOrdersCount: number;
    todaySales: number;
    monthlyOrdersCount: number;
    monthlySales: number;
    pendingCount: number;
    totalProducts: number;
  };
  salesChart: { date: string; revenue: number; orders: number }[];
  lowStock: {
    productId: string;
    sku: string;
    name: BilingualText;
    size: string;
    color: string;
    stock: number;
  }[];
  topProducts: {
    id: string;
    sku: string;
    name: BilingualText;
    soldCount: number;
    price: number;
    image: string;
  }[];
  recentOrders: Order[];
}

export function AdminDashboardTab() {
  const { lang, dict } = useApp();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashboardPayload>('/api/admin/dashboard', { admin: true })
      .then((res) => setData(res))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="py-12 text-sm text-[#525866]">...</div>;
  }

  const kpis = [
    { label: dict.admin.todayOrders, value: formatNumber(data.metrics.todayOrdersCount, lang) },
    { label: dict.admin.todaySales, value: formatPrice(data.metrics.todaySales, lang) },
    { label: dict.admin.monthlySales, value: formatPrice(data.metrics.monthlySales, lang) },
    { label: dict.admin.pendingOrders, value: formatNumber(data.metrics.pendingCount, lang), warn: data.metrics.pendingCount > 0 },
  ];

  return (
    <div className="space-y-8">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white border border-[#E4E6EB] rounded-lg p-5">
            <p className="text-xs font-medium text-[#525866]">{k.label}</p>
            <p
              className={`mt-2 text-2xl font-semibold tabular-nums ${
                k.warn ? 'text-[#B45309]' : 'text-[#141619]'
              }`}
            >
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Chart.js Sales Chart */}
      <section className="bg-white border border-[#E4E6EB] rounded-lg p-6">
        <h2 className="text-sm font-semibold text-[#141619] mb-4">{dict.admin.salesChartTitle}</h2>
        <SalesChart data={data.salesChart} lang={lang} revenueLabel={dict.admin.revenue} />
      </section>

      {/* Low Stock & Top Selling */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E4E6EB] rounded-lg p-6">
          <h2 className="text-sm font-semibold text-[#141619] mb-4">{dict.admin.lowStockTitle}</h2>
          {data.lowStock.length === 0 ? (
            <p className="text-xs text-[#525866]">{dict.admin.noLowStock}</p>
          ) : (
            <table className="w-full text-xs text-left tabular-nums">
              <thead>
                <tr className="border-b border-[#E4E6EB] text-[#525866]">
                  <th className="py-2">{dict.admin.item}</th>
                  <th className="py-2">{dict.shop.size}</th>
                  <th className="py-2 text-right">{dict.product.availableStock}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {data.lowStock.slice(0, 8).map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-2.5 pr-2 font-medium text-[#141619]">
                      {pickLocalized(item.name, lang)}
                    </td>
                    <td className="py-2.5 text-[#525866]">
                      {item.size} / {item.color}
                    </td>
                    <td
                      className={`py-2.5 text-right font-semibold ${
                        item.stock === 0 ? 'text-[#B91C1C]' : 'text-[#B45309]'
                      }`}
                    >
                      {formatNumber(item.stock, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="bg-white border border-[#E4E6EB] rounded-lg p-6">
          <h2 className="text-sm font-semibold text-[#141619] mb-4">{dict.admin.topProductsTitle}</h2>
          <ul className="divide-y divide-[#E4E6EB]">
            {data.topProducts.map((p) => (
              <li key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3 min-w-0">
                  {p.image && (
                    <img
                      src={p.image}
                      alt={pickLocalized(p.name, lang)}
                      referrerPolicy="no-referrer"
                      className="w-9 h-11 object-cover rounded bg-[#F7F7F5] shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-[#141619] truncate">{pickLocalized(p.name, lang)}</p>
                    <p className="text-[#525866] font-mono-num">{p.sku}</p>
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <p className="font-semibold text-[#141619]">
                    {formatNumber(p.soldCount, lang)} {dict.admin.unitsSold}
                  </p>
                  <p className="text-[#525866]">{formatPrice(p.price, lang)}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
