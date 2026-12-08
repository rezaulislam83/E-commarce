import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { formatNumber, formatPrice, pickLocalized } from '../../shared/commerce';
import { useApp } from '../context/AppContext';

export function CartPage() {
  const {
    lang,
    dict,
    settings,
    cart,
    updateCartQty,
    removeFromCart,
    applyCoupon,
    removeCoupon,
    navigate,
    showToast,
  } = useApp();

  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);

  const freeThreshold = settings?.freeDeliveryThreshold ?? 5000;
  const remainingForFree = Math.max(0, freeThreshold - cart.estimatedTotal);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponError(null);
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
      showToast(dict.cart.couponApplied);
    } catch (err) {
      setCouponError((err as Error).message);
    } finally {
      setApplying(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-[#141619]">
          {dict.cart.emptyTitle}
        </h1>
        <p className="mt-2 text-sm text-[#525866]">{dict.cart.emptyBody}</p>
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="mt-6 px-6 py-3 bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-semibold rounded-md cursor-pointer"
        >
          {dict.cart.continueShopping}
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-editorial text-3xl font-semibold text-[#141619] pb-6 border-b border-[#E4E6EB]">
        {dict.cart.title}
      </h1>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Line Items */}
        <section className="lg:col-span-8 divide-y divide-[#E4E6EB]">
          {cart.items.map((item) => {
            const title = pickLocalized(item.product.name, lang);
            return (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="py-5 flex gap-4 sm:gap-6 items-start"
              >
                <a
                  href={`/product/${item.product.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/product/${item.product.slug}`);
                  }}
                  className="w-20 sm:w-24 aspect-[3/4] bg-[#F7F7F5] rounded overflow-hidden shrink-0"
                >
                  {item.product.images[0]?.url && (
                    <img
                      src={item.product.images[0].url}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </a>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <a
                        href={`/product/${item.product.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/product/${item.product.slug}`);
                        }}
                        className="text-base font-semibold text-[#141619] hover:text-[#0F4C3A]"
                      >
                        {title}
                      </a>
                      <p className="mt-1 text-xs text-[#525866]">
                        {dict.shop.size}: {item.size} · {dict.shop.color}: {item.color}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-[#141619] tabular-nums shrink-0">
                      {formatPrice(item.lineTotal, lang)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E4E6EB] rounded-md">
                      <button
                        type="button"
                        aria-label={`${dict.cart.decreaseQty}: ${title}`}
                        onClick={() =>
                          void updateCartQty(item.productId, item.size, item.color, item.quantity - 1)
                        }
                        className="w-8 h-8 hover:bg-[#F7F7F5] cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-9 text-center text-sm font-medium tabular-nums">
                        {formatNumber(item.quantity, lang)}
                      </span>
                      <button
                        type="button"
                        aria-label={`${dict.cart.increaseQty}: ${title}`}
                        onClick={() =>
                          void updateCartQty(item.productId, item.size, item.color, item.quantity + 1).catch(
                            (err: Error) => showToast(err.message)
                          )
                        }
                        className="w-8 h-8 hover:bg-[#F7F7F5] cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void removeFromCart(item.productId, item.size, item.color)}
                      aria-label={`${dict.cart.remove}: ${title}`}
                      className="inline-flex items-center gap-1.5 text-xs text-[#525866] hover:text-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{dict.cart.remove}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* Order Summary & Coupon */}
        <aside className="lg:col-span-4 bg-[#F7F7F5] border border-[#E4E6EB] rounded-lg p-6 space-y-5">
          {freeThreshold > 0 && (
            <div className="text-xs text-[#141619] pb-4 border-b border-[#E4E6EB]">
              {remainingForFree === 0 ? (
                <p className="font-medium text-[#15803D]">{dict.cart.freeDeliveryUnlocked}</p>
              ) : (
                <p>
                  <span className="font-semibold tabular-nums">
                    {formatPrice(remainingForFree, lang)}
                  </span>{' '}
                  {dict.cart.freeDeliveryRemaining}
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={dict.cart.couponPlaceholder}
                aria-label={dict.cart.couponPlaceholder}
                className="flex-1 px-3 py-2 text-sm bg-white border border-[#E4E6EB] rounded-md uppercase"
              />
              <button
                type="submit"
                disabled={applying}
                className="px-4 py-2 text-xs font-semibold bg-[#141619] text-white rounded-md hover:bg-neutral-800 whitespace-nowrap cursor-pointer"
              >
                {dict.cart.applyCoupon}
              </button>
            </div>
            {couponError && <p className="text-xs text-[#B91C1C]">{couponError}</p>}
            {cart.couponCode && (
              <div className="flex items-center justify-between text-xs text-[#0F4C3A] pt-1">
                <span className="font-semibold font-mono-num">{cart.couponCode}</span>
                <button
                  type="button"
                  onClick={() => void removeCoupon()}
                  className="underline cursor-pointer"
                >
                  {dict.cart.removeCoupon}
                </button>
              </div>
            )}
          </form>

          <dl className="space-y-2.5 text-sm border-t border-[#E4E6EB] pt-4 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-[#525866]">{dict.cart.subtotal}</dt>
              <dd className="font-medium text-[#141619]">{formatPrice(cart.subtotal, lang)}</dd>
            </div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <dt>{dict.cart.discount}</dt>
                <dd className="font-medium">−{formatPrice(cart.discountAmount, lang)}</dd>
              </div>
            )}
            <div className="flex justify-between text-base font-semibold text-[#141619] pt-2.5 border-t border-[#E4E6EB]">
              <dt>{dict.cart.estimatedTotal}</dt>
              <dd>{formatPrice(cart.estimatedTotal, lang)}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3 px-5 bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            {dict.cart.proceedCheckout}
          </button>
        </aside>
      </div>
    </main>
  );
}
