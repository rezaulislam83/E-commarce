import React, { useCallback, useEffect, useState } from 'react';
import { formatDate, formatNumber, formatPrice, pickLocalized } from '../../../shared/commerce';
import type { Banner, BilingualText, Category, Coupon, Review } from '../../../shared/types';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';

// ---------- Categories ----------
export function AdminCategoriesTab() {
  const { lang, dict, refreshBootstrap, showToast } = useApp();
  const [categories, setCategories] = useState<Category[]>([]);
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descBn, setDescBn] = useState('');
  const [descEn, setDescEn] = useState('');

  const load = useCallback(async () => {
    const res = await apiRequest<{ categories: Category[] }>('/api/admin/categories', { admin: true });
    setCategories(res.categories);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/categories', {
        method: 'POST',
        admin: true,
        body: JSON.stringify({ name: { bn: nameBn, en: nameEn }, description: { bn: descBn, en: descEn } }),
      });
      setNameBn('');
      setNameEn('');
      setDescBn('');
      setDescEn('');
      await load();
      await refreshBootstrap();
      showToast(dict.admin.savedSuccess);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/categories/${id}`, { method: 'DELETE', admin: true });
    await load();
    await refreshBootstrap();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#141619]">{dict.admin.addCategory}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            required
            value={nameBn}
            onChange={(e) => setNameBn(e.target.value)}
            placeholder={dict.admin.nameBn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            placeholder={dict.admin.nameEn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={descBn}
            onChange={(e) => setDescBn(e.target.value)}
            placeholder={dict.admin.descBn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={descEn}
            onChange={(e) => setDescEn(e.target.value)}
            placeholder={dict.admin.descEn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#0F4C3A] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          {dict.admin.save}
        </button>
      </form>

      <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E4E6EB] bg-[#F7F7F5] text-[#525866]">
              <th className="py-3 px-4">{dict.admin.nameBn}</th>
              <th className="py-3 px-4">{dict.admin.nameEn}</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4 text-right">{dict.admin.action}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E6EB]">
            {categories.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-medium">{c.name.bn}</td>
                <td className="py-3 px-4 text-[#525866]">{c.name.en}</td>
                <td className="py-3 px-4 font-mono-num text-[#525866]">{c.slug}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => void handleDelete(c.id)}
                    className="text-[#B91C1C] font-semibold hover:underline cursor-pointer"
                  >
                    {dict.admin.delete}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Coupons ----------
export function AdminCouponsTab() {
  const { lang, dict, showToast } = useApp();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('1000');
  const [usageLimit, setUsageLimit] = useState('100');
  const [expiresAt, setExpiresAt] = useState('2028-12-31');

  const load = useCallback(async () => {
    const res = await apiRequest<{ coupons: Coupon[] }>('/api/admin/coupons', { admin: true });
    setCoupons(res.coupons);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/coupons', {
        method: 'POST',
        admin: true,
        body: JSON.stringify({
          code,
          type,
          value: Number(value),
          minOrderAmount: Number(minOrderAmount),
          usageLimit: Number(usageLimit),
          expiresAt,
        }),
      });
      setCode('');
      await load();
      showToast(dict.admin.savedSuccess);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/coupons/${id}`, { method: 'DELETE', admin: true });
    await load();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#141619]">{dict.admin.addCoupon}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={dict.admin.couponCode}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md uppercase font-mono-num"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')}
            className="px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
          >
            <option value="percentage">{dict.admin.percentage}</option>
            <option value="fixed">{dict.admin.fixed}</option>
          </select>
          <input
            type="number"
            required
            min={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={dict.admin.couponValue}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(e.target.value)}
            placeholder={dict.admin.minOrder}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
          />
          <input
            type="number"
            min={0}
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            placeholder={dict.admin.usageLimit}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
          />
          <input
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            aria-label={dict.admin.expiresAt}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#0F4C3A] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          {dict.admin.save}
        </button>
      </form>

      <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums">
          <thead>
            <tr className="border-b border-[#E4E6EB] bg-[#F7F7F5] text-[#525866]">
              <th className="py-3 px-4">{dict.admin.couponCode}</th>
              <th className="py-3 px-4">{dict.admin.couponValue}</th>
              <th className="py-3 px-4">{dict.admin.minOrder}</th>
              <th className="py-3 px-4">{dict.admin.usageLimit}</th>
              <th className="py-3 px-4">{dict.admin.expiresAt}</th>
              <th className="py-3 px-4 text-right">{dict.admin.action}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E6EB]">
            {coupons.map((c) => (
              <tr key={c.id}>
                <td className="py-3 px-4 font-mono-num font-semibold">{c.code}</td>
                <td className="py-3 px-4">
                  {c.type === 'percentage' ? `${formatNumber(c.value, lang)}%` : formatPrice(c.value, lang)}
                </td>
                <td className="py-3 px-4">{formatPrice(c.minOrderAmount, lang)}</td>
                <td className="py-3 px-4">
                  {formatNumber(c.usedCount, lang)} / {formatNumber(c.usageLimit, lang)}
                </td>
                <td className="py-3 px-4">{formatDate(c.expiresAt, lang)}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => void handleDelete(c.id)}
                    className="text-[#B91C1C] font-semibold hover:underline cursor-pointer"
                  >
                    {dict.admin.delete}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Banners ----------
export function AdminBannersTab() {
  const { lang, dict, refreshBootstrap, showToast } = useApp();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [titleBn, setTitleBn] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [subBn, setSubBn] = useState('');
  const [subEn, setSubEn] = useState('');
  const [link, setLink] = useState('/products');
  const [image, setImage] = useState('/src/assets/images/hero_heritage_banner_1796656430116.jpg');

  const load = useCallback(async () => {
    const res = await apiRequest<{ banners: Banner[] }>('/api/admin/banners', { admin: true });
    setBanners(res.banners);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/admin/banners', {
        method: 'POST',
        admin: true,
        body: JSON.stringify({
          title: { bn: titleBn, en: titleEn },
          subtitle: { bn: subBn, en: subEn },
          link,
          image,
        }),
      });
      setTitleBn('');
      setTitleEn('');
      setSubBn('');
      setSubEn('');
      await load();
      await refreshBootstrap();
      showToast(dict.admin.savedSuccess);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/banners/${id}`, { method: 'DELETE', admin: true });
    await load();
    await refreshBootstrap();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleAdd} className="bg-white border border-[#E4E6EB] rounded-lg p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#141619]">{dict.admin.addBanner}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            required
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            placeholder={dict.admin.bannerTitleBn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder={dict.admin.bannerTitleEn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={subBn}
            onChange={(e) => setSubBn(e.target.value)}
            placeholder={dict.admin.bannerSubBn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={subEn}
            onChange={(e) => setSubEn(e.target.value)}
            placeholder={dict.admin.bannerSubEn}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder={dict.admin.bannerLink}
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
          <input
            required
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="Image URL"
            className="px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
          />
        </div>
        <button
          type="submit"
          className="px-4 py-2 bg-[#0F4C3A] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          {dict.admin.save}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-[#E4E6EB] rounded-lg overflow-hidden">
            <img src={b.image} alt="" className="w-full h-36 object-cover bg-[#F7F7F5]" />
            <div className="p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#141619]">{pickLocalized(b.title, lang)}</p>
                <p className="text-xs text-[#525866] mt-0.5">{b.link}</p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(b.id)}
                className="text-xs font-semibold text-[#B91C1C] hover:underline cursor-pointer"
              >
                {dict.admin.delete}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------- Reviews Moderation ----------
export function AdminReviewsTab() {
  const { lang, dict, showToast } = useApp();
  const [reviews, setReviews] = useState<(Review & { productName: BilingualText })[]>([]);

  const load = useCallback(async () => {
    const res = await apiRequest<{ reviews: (Review & { productName: BilingualText })[] }>(
      '/api/admin/reviews',
      { admin: true }
    );
    setReviews(res.reviews);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleApprove = async (id: string, approved: boolean) => {
    await apiRequest(`/api/admin/reviews/${id}/approve`, {
      method: 'PATCH',
      admin: true,
      body: JSON.stringify({ approved }),
    });
    await load();
    showToast(dict.admin.savedSuccess);
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/reviews/${id}`, { method: 'DELETE', admin: true });
    await load();
  };

  return (
    <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-[#E4E6EB] bg-[#F7F7F5] text-[#525866]">
            <th className="py-3 px-4">{dict.admin.item}</th>
            <th className="py-3 px-4">{dict.checkout.fullName}</th>
            <th className="py-3 px-4">{dict.product.reviewComment}</th>
            <th className="py-3 px-4">{dict.admin.filterStatus}</th>
            <th className="py-3 px-4 text-right">{dict.admin.action}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E4E6EB]">
          {reviews.map((r) => (
            <tr key={r.id}>
              <td className="py-3 px-4 font-medium">{pickLocalized(r.productName, lang)}</td>
              <td className="py-3 px-4">
                <p>{r.customerName}</p>
                <p className="text-[11px] font-mono-num text-[#525866]">{r.orderNumber}</p>
              </td>
              <td className="py-3 px-4 max-w-xs text-[#525866]">
                <span className="font-semibold text-[#141619]">{formatNumber(r.rating, lang)}★</span> — {r.comment}
              </td>
              <td className="py-3 px-4">
                <span className={r.approved ? 'text-[#15803D] font-semibold' : 'text-[#B45309] font-semibold'}>
                  {r.approved ? dict.admin.approved : dict.admin.pendingReview}
                </span>
              </td>
              <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                {!r.approved && (
                  <button
                    type="button"
                    onClick={() => void handleApprove(r.id, true)}
                    className="text-[#0F4C3A] font-semibold hover:underline cursor-pointer"
                  >
                    {dict.admin.approveReview}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDelete(r.id)}
                  className="text-[#B91C1C] font-semibold hover:underline cursor-pointer"
                >
                  {dict.admin.delete}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
