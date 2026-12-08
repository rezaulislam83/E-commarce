import React, { useEffect, useState } from 'react';
import { Heart, Ruler, Star, X, ZoomIn } from 'lucide-react';
import {
  formatDate,
  formatNumber,
  formatPrice,
  getDiscountPercent,
  getEffectivePrice,
  localizeDigits,
  pickLocalized,
} from '../../shared/commerce';
import type { Category, Product, Review } from '../../shared/types';
import { ProductCard } from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

interface ProductDetailPayload {
  product: Product;
  category: Category | null;
  reviews: Review[];
  averageRating: number;
  related: Product[];
}

export function ProductDetailPage({ slug }: { slug: string }) {
  const { lang, dict, addToCart, wishlistIds, toggleWishlist, navigate, showToast } = useApp();
  const [data, setData] = useState<ProductDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Review form state
  const [revOrderNumber, setRevOrderNumber] = useState('');
  const [revPhone, setRevPhone] = useState('');
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revMessage, setRevMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [revSubmitting, setRevSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError(null);
    apiRequest<ProductDetailPayload>(`/api/products/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!mounted) return;
        setData(res);
        setActiveImageIdx(0);
        const firstInStock = res.product.variants.find((v) => v.stock > 0) ?? res.product.variants[0];
        if (firstInStock) {
          setSelectedSize(firstInStock.size);
          setSelectedColor(firstInStock.color);
        }
        setQuantity(1);
      })
      .catch((err: Error) => {
        if (mounted) setError(err.message);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 animate-pulse">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 aspect-[3/4] bg-[#F7F7F5] rounded-md" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 w-2/3 bg-[#F7F7F5] rounded" />
            <div className="h-6 w-1/3 bg-[#F7F7F5] rounded" />
            <div className="h-24 w-full bg-[#F7F7F5] rounded" />
          </div>
        </div>
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#141619]">
          {dict.errors.notFoundTitle}
        </h1>
        <p className="mt-2 text-sm text-[#525866]">{dict.errors.notFoundBody}</p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-6 px-6 py-2.5 bg-[#0F4C3A] text-white text-sm font-medium rounded-md cursor-pointer"
        >
          {dict.cart.continueShopping}
        </button>
      </main>
    );
  }

  const { product, category, reviews, averageRating, related } = data;
  const title = pickLocalized(product.name, lang);
  const description = pickLocalized(product.description, lang);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const isWishlisted = wishlistIds.includes(product.id);

  const uniqueSizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const uniqueColors = Array.from(
    new Map(product.variants.map((v) => [v.color, v.colorHex])).entries()
  );

  const activeVariant = product.variants.find(
    (v) => v.size === selectedSize && v.color === selectedColor
  );
  const availableStock = activeVariant?.stock ?? 0;
  const mainImg = product.images[activeImageIdx]?.url ?? product.images[0]?.url ?? '';

  const handleSizeSelect = (sz: string) => {
    setSelectedSize(sz);
    const matching = product.variants.find((v) => v.size === sz && v.color === selectedColor);
    if (!matching) {
      const firstForSize = product.variants.find((v) => v.size === sz);
      if (firstForSize) setSelectedColor(firstForSize.color);
    }
    setQuantity(1);
  };

  const handleColorSelect = (clr: string) => {
    setSelectedColor(clr);
    const matching = product.variants.find((v) => v.size === selectedSize && v.color === clr);
    if (!matching) {
      const firstForColor = product.variants.find((v) => v.color === clr);
      if (firstForColor) setSelectedSize(firstForColor.size);
    }
    setQuantity(1);
  };

  const handleAddToCart = async (goCheckout = false) => {
    if (!activeVariant || activeVariant.stock <= 0) return;
    setAdding(true);
    try {
      await addToCart(product.id, activeVariant.size, activeVariant.color, quantity);
      if (goCheckout) navigate('/checkout');
    } catch (err) {
      showToast((err as Error).message);
    } finally {
      setAdding(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevMessage(null);
    setRevSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          orderNumber: revOrderNumber,
          phone: revPhone,
          customerName: revName,
          rating: revRating,
          comment: revComment,
        }),
      });
      setRevMessage({ type: 'ok', text: res.message });
      setRevOrderNumber('');
      setRevPhone('');
      setRevName('');
      setRevComment('');
    } catch (err) {
      setRevMessage({ type: 'err', text: (err as Error).message });
    } finally {
      setRevSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Contiguous Gallery + Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Gallery with Zoom */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="relative aspect-[3/4] bg-[#F7F7F5] rounded-md overflow-hidden group">
            {mainImg && (
              <img
                src={mainImg}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 cursor-zoom-in"
                onClick={() => setZoomOpen(true)}
              />
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label={dict.product.zoomHint}
              className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/90 text-xs font-medium text-[#141619] rounded-md shadow-sm cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
              <span>{dict.product.zoomHint}</span>
            </button>
          </div>

          {product.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {product.images.map((img, idx) => (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`Image ${idx + 1}`}
                  className={`w-20 aspect-[3/4] rounded overflow-hidden border-2 shrink-0 cursor-pointer ${
                    idx === activeImageIdx ? 'border-[#0F4C3A]' : 'border-transparent opacity-75'
                  }`}
                >
                  <img
                    src={img.thumbUrl || img.url}
                    alt={`${title} ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div className="border-b border-[#E4E6EB] pb-5">
            <div className="flex items-center gap-2 text-xs text-[#525866]">
              {category && <span>{pickLocalized(category.name, lang)}</span>}
              {category && <span aria-hidden="true">·</span>}
              <span className="font-mono-num">
                {dict.product.sku}: {product.sku}
              </span>
              {reviews.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#141619] font-medium tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    {localizeDigits(averageRating, lang)} ({formatNumber(reviews.length, lang)})
                  </span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-[#141619] text-balance">
              {title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#141619]">
                {formatPrice(effectivePrice, lang)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-base text-[#525866] line-through">
                    {formatPrice(product.price, lang)}
                  </span>
                  <span className="text-sm font-semibold text-[#0F4C3A]">
                    -{localizeDigits(discountPct, lang)}%
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Size Selector */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-sm font-semibold text-[#141619]">{dict.product.selectSize}</span>
              <button
                type="button"
                onClick={() => setSizeChartOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F4C3A] hover:underline cursor-pointer"
              >
                <Ruler className="w-3.5 h-3.5" />
                <span>{dict.product.sizeChart}</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {uniqueSizes.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleSizeSelect(sz)}
                  className={`min-w-[48px] px-3.5 py-2 text-sm font-medium rounded-md border transition-colors cursor-pointer ${
                    selectedSize === sz
                      ? 'border-[#0F4C3A] bg-[#0F4C3A] text-white'
                      : 'border-[#E4E6EB] text-[#141619] hover:border-[#141619]'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          {/* Color Selector */}
          <div>
            <span className="block text-sm font-semibold text-[#141619] mb-2.5">
              {dict.product.selectColor}: <span className="font-normal text-[#525866]">{selectedColor}</span>
            </span>
            <div className="flex flex-wrap gap-2.5">
              {uniqueColors.map(([clr, hex]) => (
                <button
                  key={clr}
                  type="button"
                  onClick={() => handleColorSelect(clr)}
                  className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    selectedColor === clr
                      ? 'border-[#141619] bg-[#F7F7F5] text-[#141619]'
                      : 'border-[#E4E6EB] text-[#525866] hover:border-[#141619]'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: hex }}
                  />
                  <span>{clr}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Live Stock Status + Quantity */}
          <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y border-[#E4E6EB]">
            <div className="text-sm">
              {availableStock > 0 ? (
                <span className="text-[#15803D] font-medium tabular-nums">
                  {dict.product.availableStock}: {formatNumber(availableStock, lang)} {dict.product.pcs}
                </span>
              ) : (
                <span className="text-[#B91C1C] font-medium">{dict.shop.outOfStock}</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-[#525866]">{dict.product.quantity}</span>
              <div className="inline-flex items-center border border-[#E4E6EB] rounded-md">
                <button
                  type="button"
                  aria-label={dict.cart.decreaseQty}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 text-base font-medium hover:bg-[#F7F7F5] cursor-pointer"
                >
                  −
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">
                  {formatNumber(quantity, lang)}
                </span>
                <button
                  type="button"
                  aria-label={dict.cart.increaseQty}
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                  className="w-9 h-9 text-base font-medium hover:bg-[#F7F7F5] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={availableStock <= 0 || adding}
              onClick={() => void handleAddToCart(false)}
              className="flex-1 py-3 px-6 bg-[#0F4C3A] hover:bg-[#0B3B2D] disabled:opacity-45 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              {dict.product.addToCart}
            </button>
            <button
              type="button"
              disabled={availableStock <= 0 || adding}
              onClick={() => void handleAddToCart(true)}
              className="flex-1 py-3 px-6 border border-[#141619] text-[#141619] hover:bg-[#141619] hover:text-white disabled:opacity-45 text-sm font-semibold rounded-md transition-colors cursor-pointer"
            >
              {dict.product.buyNow}
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={isWishlisted ? dict.shop.removeFromWishlist : dict.shop.addToWishlist}
              className="w-12 h-12 border border-[#E4E6EB] hover:border-[#141619] rounded-md flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${isWishlisted ? 'fill-[#0F4C3A] text-[#0F4C3A]' : 'text-[#141619]'}`}
              />
            </button>
          </div>

          {/* Description */}
          <div className="pt-2 space-y-2">
            <h2 className="text-sm font-semibold text-[#141619]">{dict.product.description}</h2>
            <p className="text-sm text-[#525866] leading-relaxed">{description}</p>
          </div>
        </div>
      </div>

      {/* Reviews & Verified Review Form */}
      <section className="mt-20 pt-12 border-t border-[#E4E6EB] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7 space-y-5">
          <h2 className="font-editorial text-2xl font-semibold text-[#141619]">
            {dict.product.reviews} ({formatNumber(reviews.length, lang)})
          </h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#525866]">{dict.product.noReviews}</p>
          ) : (
            <div className="divide-y divide-[#E4E6EB]">
              {reviews.map((rev) => (
                <article key={rev.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-[#141619]">{rev.customerName}</span>
                    <span className="text-xs text-[#525866]">{formatDate(rev.createdAt, lang)}</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-500' : 'text-neutral-300'}`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#525866] leading-relaxed">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-[#F7F7F5] border border-[#E4E6EB] rounded-lg p-6">
          <h3 className="text-base font-semibold text-[#141619]">{dict.product.writeReview}</h3>
          <p className="mt-1 text-xs text-[#525866] leading-relaxed">{dict.product.reviewHelper}</p>

          <form onSubmit={handleReviewSubmit} className="mt-5 space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rev-order" className="block text-xs font-medium text-[#141619] mb-1">
                  {dict.product.orderId}
                </label>
                <input
                  id="rev-order"
                  required
                  value={revOrderNumber}
                  onChange={(e) => setRevOrderNumber(e.target.value)}
                  placeholder="TG-2026-1001"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="rev-phone" className="block text-xs font-medium text-[#141619] mb-1">
                  {dict.product.mobile}
                </label>
                <input
                  id="rev-phone"
                  required
                  value={revPhone}
                  onChange={(e) => setRevPhone(e.target.value)}
                  placeholder="01711000111"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rev-name" className="block text-xs font-medium text-[#141619] mb-1">
                  {dict.product.reviewerName}
                </label>
                <input
                  id="rev-name"
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
                />
              </div>
              <div>
                <label htmlFor="rev-rating" className="block text-xs font-medium text-[#141619] mb-1">
                  {dict.product.rating}
                </label>
                <select
                  id="rev-rating"
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {localizeDigits(n, lang)} / {localizeDigits(5, lang)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rev-comment" className="block text-xs font-medium text-[#141619] mb-1">
                {dict.product.reviewComment}
              </label>
              <textarea
                id="rev-comment"
                required
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md"
              />
            </div>

            {revMessage && (
              <p
                className={`text-xs font-medium ${
                  revMessage.type === 'ok' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {revMessage.text}
              </p>
            )}

            <button
              type="submit"
              disabled={revSubmitting}
              className="w-full py-2.5 px-4 bg-[#141619] hover:bg-neutral-800 text-white text-sm font-medium rounded-md transition-colors cursor-pointer"
            >
              {dict.product.submitReview}
            </button>
          </form>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-20 pt-12 border-t border-[#E4E6EB]">
          <h2 className="font-editorial text-2xl font-semibold text-[#141619] mb-8">
            {dict.product.relatedProducts}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Image Zoom Lightbox */}
      {zoomOpen && mainImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label={dict.product.close}
            className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white text-[#141619] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={mainImg}
            alt={title}
            referrerPolicy="no-referrer"
            className="max-h-[88vh] max-w-[92vw] object-contain rounded"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Size Chart Dialog */}
      {sizeChartOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={dict.product.sizeChart}
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setSizeChartOpen(false)}
        >
          <div
            className="bg-white rounded-lg max-w-md w-full p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E4E6EB] pb-3">
              <h3 className="text-base font-semibold text-[#141619]">{dict.product.sizeChart}</h3>
              <button
                type="button"
                onClick={() => setSizeChartOpen(false)}
                aria-label={dict.product.close}
                className="w-8 h-8 rounded hover:bg-[#F7F7F5] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <table className="w-full text-sm text-left tabular-nums">
              <thead>
                <tr className="border-b border-[#E4E6EB] text-xs text-[#525866]">
                  <th className="py-2">{dict.shop.size}</th>
                  <th className="py-2">{dict.product.sizeChartChest}</th>
                  <th className="py-2">{dict.product.sizeChartLength}</th>
                  <th className="py-2">{dict.product.sizeChartShoulder}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E6EB]">
                {[
                  ['S', '38', '40', '17'],
                  ['M', '40', '42', '17.5'],
                  ['L', '42', '44', '18.5'],
                  ['XL', '44', '45', '19.5'],
                ].map(([sz, ch, len, sh]) => (
                  <tr key={sz}>
                    <td className="py-2.5 font-semibold">{sz}</td>
                    <td className="py-2.5">{localizeDigits(ch, lang)}</td>
                    <td className="py-2.5">{localizeDigits(len, lang)}</td>
                    <td className="py-2.5">{localizeDigits(sh, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
