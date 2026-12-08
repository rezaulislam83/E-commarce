import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatPrice, pickLocalized } from '../../shared/commerce';
import { ProductCard } from '../components/ProductCard';
import { useApp } from '../context/AppContext';

type CollectionTab = 'featured' | 'new' | 'sale';

export function HomePage() {
  const { lang, dict, settings, banners, categories, featured, newArrivals, onSale, navigate } = useApp();
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<CollectionTab>('featured');

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const currentBanner = banners[slideIdx % Math.max(1, banners.length)];
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const visibleProducts =
    activeTab === 'featured'
      ? featured
      : activeTab === 'new'
        ? newArrivals
        : onSale;

  return (
    <main>
      {/* 1. Editorial Hero Banner Slider */}
      <section className="relative bg-[#141619] overflow-hidden">
        {currentBanner && (
          <div className="relative h-[500px] sm:h-[560px] lg:h-[620px] w-full">
            <img
              src={currentBanner.image}
              alt={pickLocalized(currentBanner.title, lang)}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-black/15" />

            <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
              <div className="max-w-xl text-white">
                <p className="text-sm font-medium text-neutral-200 tracking-wide">
                  {dict.home.heroEyebrow}
                </p>
                <h1 className="mt-3 font-editorial text-3xl sm:text-5xl font-semibold leading-[1.15] text-balance">
                  {pickLocalized(currentBanner.title, lang)}
                </h1>
                <p className="mt-4 text-base text-neutral-200 leading-relaxed max-w-lg">
                  {pickLocalized(currentBanner.subtitle, lang)}
                </p>
                <div className="mt-8 flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => navigate(currentBanner.link || '/products')}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{pickLocalized(currentBanner.ctaText, lang) || dict.home.shopNow}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {banners.length > 1 && (
              <div className="absolute bottom-6 right-6 sm:right-10 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev - 1 + banners.length) % banners.length)}
                  aria-label={dict.home.prevSlide}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlideIdx((prev) => (prev + 1) % banners.length)}
                  aria-label={dict.home.nextSlide}
                  className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Shop by Category Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14">
        <div className="flex items-end justify-between gap-4 border-b border-[#E4E6EB] pb-4">
          <h2 className="font-editorial text-2xl font-semibold text-[#141619]">
            {dict.home.categoriesTitle}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="text-sm font-medium text-[#0F4C3A] hover:underline whitespace-nowrap cursor-pointer"
          >
            {dict.home.viewAll}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/products?category=${cat.slug}`)}
              className="text-left p-5 bg-[#F7F7F5] hover:bg-[#EFEFED] border border-transparent hover:border-[#D5D8DE] rounded-md transition-colors cursor-pointer"
            >
              <span className="block text-base font-semibold text-[#141619]">
                {pickLocalized(cat.name, lang)}
              </span>
              <span className="mt-1.5 block text-xs text-[#525866] line-clamp-2 leading-relaxed">
                {pickLocalized(cat.description, lang)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Curated Collection Showcase (Featured / New Arrivals / Offers) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E4E6EB]">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141619]">
              {activeTab === 'featured'
                ? dict.home.featuredTitle
                : activeTab === 'new'
                  ? dict.home.newArrivalsTitle
                  : dict.home.saleTitle}
            </h2>
            <p className="mt-1 text-sm text-[#525866]">
              {activeTab === 'featured'
                ? dict.home.featuredSubtitle
                : activeTab === 'new'
                  ? dict.home.newArrivalsSubtitle
                  : dict.home.saleSubtitle}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Collection sections"
            className="inline-flex items-center gap-1 p-1 bg-[#F7F7F5] rounded-md self-start sm:self-auto"
          >
            {(
              [
                { id: 'featured', label: dict.home.featuredTitle },
                { id: 'new', label: dict.home.newArrivalsTitle },
                { id: 'sale', label: dict.home.saleTitle },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-white text-[#141619] shadow-sm'
                    : 'text-[#525866] hover:text-[#141619]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              category={categoryMap.get(product.categoryId)}
            />
          ))}
        </div>

        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="inline-flex items-center gap-2 px-6 py-3 border border-[#141619] text-[#141619] hover:bg-[#141619] hover:text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            <span>{dict.home.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 4. Craftsmanship & Delivery Trust Bar */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="bg-[#F7F7F5] border border-[#E4E6EB] rounded-lg p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#141619] text-balance">
              {dict.home.craftTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#525866] leading-relaxed max-w-2xl">
              {dict.home.craftBody}
            </p>
          </div>
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-4 text-sm border-t lg:border-t-0 lg:border-l border-[#E4E6EB] pt-6 lg:pt-0 lg:pl-8">
            <div>
              <p className="font-semibold text-[#141619] tabular-nums">
                {formatPrice(settings?.freeDeliveryThreshold ?? 5000, lang)}+
              </p>
              <p className="text-xs text-[#525866] mt-0.5">{dict.home.freeShippingNote}</p>
            </div>
            <div>
              <p className="font-semibold text-[#141619]">{dict.checkout.cod}</p>
              <p className="text-xs text-[#525866] mt-0.5">{dict.home.codNote}</p>
            </div>
            <div>
              <p className="font-semibold text-[#141619]">{dict.home.easyReturnNote}</p>
              <p className="text-xs text-[#525866] mt-0.5 tabular-nums">
                {dict.checkout.dhakaInside}: {formatPrice(settings?.deliveryInsideDhaka ?? 70, lang)} ·{' '}
                {dict.checkout.dhakaOutside}: {formatPrice(settings?.deliveryOutsideDhaka ?? 130, lang)}
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
