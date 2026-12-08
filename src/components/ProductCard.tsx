import React, { useState } from 'react';
import { Heart } from 'lucide-react';
import {
  formatPrice,
  getDiscountPercent,
  getEffectivePrice,
  localizeDigits,
  pickLocalized,
} from '../../shared/commerce';
import type { Category, Product } from '../../shared/types';
import { useApp } from '../context/AppContext';

interface ProductCardProps {
  product: Product;
  category?: Category;
}

export function ProductCard({ product, category }: ProductCardProps) {
  const { lang, dict, wishlistIds, toggleWishlist, navigate } = useApp();
  const [imgError, setImgError] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const title = pickLocalized(product.name, lang);
  const categoryName = category ? pickLocalized(category.name, lang) : '';
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const mainImage = product.images[0]?.url;

  const openProduct = (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(`/product/${product.slug}`);
  };

  return (
    <article className="group flex flex-col bg-white transition-transform duration-200 hover:-translate-y-0.5">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F7F5] rounded-md">
        <a
          href={`/product/${product.slug}`}
          onClick={openProduct}
          className="block w-full h-full"
          aria-label={title}
        >
          {mainImage && !imgError ? (
            <img
              src={mainImage}
              alt={title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#F7F7F5] to-[#EAECE9] text-[#525866]">
              <span className="font-editorial text-lg text-[#141619]">{title}</span>
              <span className="text-xs mt-1">{product.sku}</span>
            </div>
          )}
        </a>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `${dict.shop.removeFromWishlist}: ${title}`
              : `${dict.shop.addToWishlist}: ${title}`
          }
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 hover:bg-white flex items-center justify-center text-[#141619] shadow-sm transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-[#0F4C3A] text-[#0F4C3A]' : ''}`}
            strokeWidth={1.8}
          />
        </button>
      </div>

      <div className="pt-3.5 flex-1 flex flex-col">
        <div className="flex items-center gap-1.5 text-xs text-[#525866]">
          {categoryName && <span>{categoryName}</span>}
          {categoryName && <span aria-hidden="true">·</span>}
          <span>
            {totalStock <= 0
              ? dict.shop.outOfStock
              : totalStock <= 5
                ? dict.shop.lowStock
                : dict.shop.inStock}
          </span>
          {discountPct > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#0F4C3A] font-medium">
                {localizeDigits(discountPct, lang)}% {dict.shop.discountLabel}
              </span>
            </>
          )}
        </div>

        <h3 className="mt-1 text-[15px] font-semibold text-[#141619] leading-snug">
          <a
            href={`/product/${product.slug}`}
            onClick={openProduct}
            className="hover:text-[#0F4C3A] transition-colors"
          >
            {title}
          </a>
        </h3>

        <div className="mt-auto pt-2 flex items-baseline gap-2.5 tabular-nums">
          <span className="text-[15px] font-semibold text-[#141619]">
            {formatPrice(effectivePrice, lang)}
          </span>
          {discountPct > 0 && (
            <span className="text-xs text-[#525866] line-through">
              {formatPrice(product.price, lang)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
