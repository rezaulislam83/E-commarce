import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { formatNumber, formatPrice, pickLocalized } from '../../../shared/commerce';
import type { Category, Product, ProductImage, ProductVariant } from '../../../shared/types';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../lib/api';

interface ProductFormState {
  id?: string;
  sku: string;
  nameBn: string;
  nameEn: string;
  descBn: string;
  descEn: string;
  categoryId: string;
  price: string;
  discountPrice: string;
  featured: boolean;
  active: boolean;
  variants: ProductVariant[];
  images: ProductImage[];
}

function createBlankForm(defaultCatId: string): ProductFormState {
  return {
    sku: `TG-${Date.now().toString().slice(-4)}`,
    nameBn: '',
    nameEn: '',
    descBn: '',
    descEn: '',
    categoryId: defaultCatId,
    price: '',
    discountPrice: '',
    featured: false,
    active: true,
    variants: [{ id: `v-${Date.now()}`, size: 'M', color: 'Emerald', colorHex: '#0F4C3A', stock: 10 }],
    images: [],
  };
}

export function AdminProductsTab() {
  const { lang, dict, refreshBootstrap, showToast } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() => createBlankForm(''));
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    const [pRes, cRes] = await Promise.all([
      apiRequest<{ products: Product[] }>('/api/admin/products', { admin: true }),
      apiRequest<{ categories: Category[] }>('/api/admin/categories', { admin: true }),
    ]);
    setProducts(pRes.products);
    setCategories(cRes.categories);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setForm(createBlankForm(categories[0]?.id ?? ''));
    setFormOpen(true);
  };

  const openEdit = (p: Product) => {
    setForm({
      id: p.id,
      sku: p.sku,
      nameBn: p.name.bn,
      nameEn: p.name.en,
      descBn: p.description.bn,
      descEn: p.description.en,
      categoryId: p.categoryId,
      price: String(p.price),
      discountPrice: p.discountPrice ? String(p.discountPrice) : '',
      featured: p.featured,
      active: p.active,
      variants: p.variants.map((v) => ({ ...v })),
      images: p.images.map((i) => ({ ...i })),
    });
    setFormOpen(true);
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('image', file);
        const uploaded = await apiRequest<{ url: string; thumbUrl: string }>('/api/admin/upload', {
          method: 'POST',
          admin: true,
          body: fd,
        });
        setForm((prev) => ({
          ...prev,
          images: [...prev.images, { url: uploaded.url, thumbUrl: uploaded.thumbUrl }],
        }));
      }
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      sku: form.sku,
      name: { bn: form.nameBn, en: form.nameEn },
      description: { bn: form.descBn, en: form.descEn },
      categoryId: form.categoryId,
      price: Number(form.price),
      discountPrice: form.discountPrice ? Number(form.discountPrice) : null,
      featured: form.featured,
      active: form.active,
      variants: form.variants,
      images: form.images,
    };

    try {
      if (form.id) {
        await apiRequest(`/api/admin/products/${form.id}`, {
          method: 'PUT',
          admin: true,
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/admin/products', {
          method: 'POST',
          admin: true,
          body: JSON.stringify(payload),
        });
      }
      setFormOpen(false);
      await load();
      await refreshBootstrap();
      showToast(dict.admin.savedSuccess);
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: 'DELETE', admin: true });
      await load();
      await refreshBootstrap();
    } catch (err) {
      showToast((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[#141619]">{dict.admin.navProducts}</h2>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0F4C3A] text-white text-xs font-semibold rounded-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{dict.admin.addProduct}</span>
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#E4E6EB] rounded-lg p-6 space-y-5"
        >
          <h3 className="text-sm font-semibold text-[#141619]">
            {form.id ? dict.admin.editProduct : dict.admin.addProduct}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{dict.admin.nameBn} *</label>
              <input
                required
                value={form.nameBn}
                onChange={(e) => setForm({ ...form, nameBn: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{dict.admin.nameEn}</label>
              <input
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{dict.admin.descBn}</label>
              <textarea
                rows={2}
                value={form.descBn}
                onChange={(e) => setForm({ ...form, descBn: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{dict.admin.descEn}</label>
              <textarea
                rows={2}
                value={form.descEn}
                onChange={(e) => setForm({ ...form, descEn: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">{dict.product.sku}</label>
              <input
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{dict.shop.category}</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pickLocalized(c.name, lang)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{dict.admin.price} *</label>
              <input
                type="number"
                required
                min={0}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{dict.admin.discountPrice}</label>
              <input
                type="number"
                min={0}
                value={form.discountPrice}
                onChange={(e) => setForm({ ...form, discountPrice: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E4E6EB] rounded-md tabular-nums"
              />
            </div>
          </div>

          {/* Variants */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#141619]">{dict.admin.variants}</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    variants: [
                      ...form.variants,
                      { id: `v-${Date.now()}`, size: 'L', color: 'Black', colorHex: '#141619', stock: 5 },
                    ],
                  })
                }
                className="text-xs font-medium text-[#0F4C3A] hover:underline cursor-pointer"
              >
                + {dict.admin.addVariant}
              </button>
            </div>
            <div className="space-y-2">
              {form.variants.map((v, idx) => (
                <div key={v.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    value={v.size}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...v, size: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder={dict.shop.size}
                    className="col-span-3 px-2.5 py-1.5 text-xs border border-[#E4E6EB] rounded"
                  />
                  <input
                    value={v.color}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...v, color: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    placeholder={dict.shop.color}
                    className="col-span-4 px-2.5 py-1.5 text-xs border border-[#E4E6EB] rounded"
                  />
                  <input
                    type="color"
                    value={v.colorHex}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...v, colorHex: e.target.value };
                      setForm({ ...form, variants: next });
                    }}
                    className="col-span-1 h-8 w-full rounded cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0}
                    value={v.stock}
                    onChange={(e) => {
                      const next = [...form.variants];
                      next[idx] = { ...v, stock: Math.max(0, Number(e.target.value) || 0) };
                      setForm({ ...form, variants: next });
                    }}
                    className="col-span-3 px-2.5 py-1.5 text-xs border border-[#E4E6EB] rounded tabular-nums"
                  />
                  <button
                    type="button"
                    aria-label={dict.admin.delete}
                    onClick={() =>
                      setForm({ ...form, variants: form.variants.filter((_, i) => i !== idx) })
                    }
                    className="col-span-1 text-[#525866] hover:text-[#B91C1C] flex justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Drag-and-Drop Sharp Image Upload */}
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-[#141619]">{dict.admin.images}</span>
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void handleFiles(e.dataTransfer.files);
              }}
              className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-[#D5D8DE] rounded-md bg-[#F7F7F5] cursor-pointer hover:border-[#0F4C3A]"
            >
              <Upload className="w-5 h-5 text-[#525866]" />
              <span className="mt-1.5 text-xs text-[#525866]">
                {uploading ? '...' : dict.admin.dropzoneHint}
              </span>
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleFiles(e.target.files)}
                className="hidden"
              />
            </label>
            {form.images.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2">
                {form.images.map((img, i) => (
                  <div key={`${img.url}-${i}`} className="relative w-16 h-20 rounded overflow-hidden border">
                    <img src={img.thumbUrl || img.url} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, images: form.images.filter((_, idx) => idx !== i) })
                      }
                      aria-label={dict.admin.delete}
                      className="absolute top-0.5 right-0.5 w-5 h-5 bg-black/70 text-white text-[10px] rounded-full cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="accent-[#0F4C3A]"
              />
              <span>{dict.admin.featured}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="accent-[#0F4C3A]"
              />
              <span>{dict.admin.active}</span>
            </label>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              className="px-5 py-2 bg-[#0F4C3A] text-white text-xs font-semibold rounded-md cursor-pointer"
            >
              {dict.admin.save}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-5 py-2 border border-[#E4E6EB] text-xs font-semibold rounded-md cursor-pointer"
            >
              {dict.admin.cancelBtn}
            </button>
          </div>
        </form>
      )}

      {/* Products Table */}
      <div className="bg-white border border-[#E4E6EB] rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums">
          <thead>
            <tr className="border-b border-[#E4E6EB] bg-[#F7F7F5] text-[#525866]">
              <th className="py-3 px-4">{dict.admin.item}</th>
              <th className="py-3 px-4">{dict.product.sku}</th>
              <th className="py-3 px-4 text-right">{dict.admin.price}</th>
              <th className="py-3 px-4 text-right">{dict.product.availableStock}</th>
              <th className="py-3 px-4">{dict.admin.filterStatus}</th>
              <th className="py-3 px-4 text-right">{dict.admin.action}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E6EB]">
            {products.map((p) => {
              const totalStock = p.variants.reduce((s, v) => s + v.stock, 0);
              return (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-medium text-[#141619]">
                    <div className="flex items-center gap-3">
                      {p.images[0]?.url && (
                        <img
                          src={p.images[0].thumbUrl || p.images[0].url}
                          alt=""
                          className="w-8 h-10 object-cover rounded bg-[#F7F7F5]"
                        />
                      )}
                      <div>
                        <p>{pickLocalized(p.name, lang)}</p>
                        {p.featured && (
                          <span className="text-[11px] text-[#0F4C3A]">{dict.admin.featured}</span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono-num text-[#525866]">{p.sku}</td>
                  <td className="py-3 px-4 text-right">
                    {formatPrice(p.discountPrice ?? p.price, lang)}
                  </td>
                  <td className="py-3 px-4 text-right">{formatNumber(totalStock, lang)}</td>
                  <td className="py-3 px-4">
                    <span className={p.active ? 'text-[#15803D]' : 'text-[#525866]'}>
                      {p.active ? dict.admin.active : dict.admin.inactive}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-3">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="text-[#0F4C3A] font-semibold hover:underline cursor-pointer"
                    >
                      {dict.admin.edit}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(p.id)}
                      className="text-[#B91C1C] font-semibold hover:underline cursor-pointer"
                    >
                      {dict.admin.delete}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
