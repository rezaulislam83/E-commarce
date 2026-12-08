import React, { useState } from 'react';
import { Heart, Menu, ShoppingBag, X } from 'lucide-react';
import { formatNumber, pickLocalized } from '../../shared/commerce';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { lang, setLang, dict, settings, cart, wishlistIds, route, navigate } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const brandName = settings ? pickLocalized(settings.logoText, lang) : dict.brand.name;
  const currentPath = route.split('?')[0];

  const navLinks = [
    { href: '/', label: dict.nav.home },
    { href: '/products', label: dict.nav.shop },
    { href: '/track', label: dict.nav.track },
    { href: '/about', label: dict.nav.about },
    { href: '/admin', label: dict.nav.admin },
  ];

  const handleNav = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    navigate(href);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E4E6EB] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleNav(e, '/')}
          className="font-editorial text-2xl font-semibold tracking-tight text-[#141619] whitespace-nowrap shrink-0"
        >
          {brandName}
        </a>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {navLinks.map((item) => {
            const active =
              item.href === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => handleNav(e, item.href)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors pb-0.5 ${
                  active
                    ? 'text-[#0F4C3A] border-b-2 border-[#0F4C3A]'
                    : 'text-[#525866] hover:text-[#141619]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch + Wishlist + Primary Cart Action */}
        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center border border-[#E4E6EB] rounded-md p-0.5 bg-[#F7F7F5]"
          >
            <button
              type="button"
              onClick={() => void setLang('bn')}
              aria-pressed={lang === 'bn'}
              className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                lang === 'bn'
                  ? 'bg-[#141619] text-white'
                  : 'text-[#525866] hover:text-[#141619]'
              }`}
            >
              বাং
            </button>
            <button
              type="button"
              onClick={() => void setLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                lang === 'en'
                  ? 'bg-[#141619] text-white'
                  : 'text-[#525866] hover:text-[#141619]'
              }`}
            >
              EN
            </button>
          </div>

          <a
            href="/wishlist"
            onClick={(e) => handleNav(e, '/wishlist')}
            aria-label={dict.nav.wishlist}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-md text-[#141619] hover:bg-[#F7F7F5] transition-colors shrink-0"
          >
            <Heart className="w-5 h-5" strokeWidth={1.75} />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[11px] font-semibold bg-[#141619] text-white rounded-full tabular-nums">
                {formatNumber(wishlistIds.length, lang)}
              </span>
            )}
          </a>

          <button
            type="button"
            onClick={() => navigate('/cart')}
            aria-label={dict.nav.cart}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#0F4C3A] hover:bg-[#0B3B2D] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" strokeWidth={1.8} />
            <span className="hidden sm:inline">{dict.nav.cart}</span>
            <span className="tabular-nums font-semibold">
              ({formatNumber(cart.totalItems, lang)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={dict.nav.menu}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#E4E6EB] text-[#141619]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E4E6EB] bg-white px-4 py-4 space-y-1"
        >
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => handleNav(e, item.href)}
              className="block py-2.5 px-3 rounded-md text-sm font-medium text-[#141619] hover:bg-[#F7F7F5]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
