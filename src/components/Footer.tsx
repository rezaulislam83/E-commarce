import React from 'react';
import { localizeDigits, pickLocalized } from '../../shared/commerce';
import { useApp } from '../context/AppContext';

export function Footer() {
  const { lang, dict, settings, categories, navigate } = useApp();
  const brandName = settings ? pickLocalized(settings.shopName, lang) : dict.brand.name;
  const tagline = settings ? pickLocalized(settings.tagline, lang) : dict.brand.tagline;
  const address = settings ? pickLocalized(settings.address, lang) : '';

  const go = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    e.preventDefault();
    navigate(path);
  };

  return (
    <footer className="bg-[#141619] text-neutral-300 border-t border-neutral-800 mt-20 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-1 space-y-3">
          <a
            href="/"
            onClick={(e) => go(e, '/')}
            className="font-editorial text-2xl font-semibold text-white tracking-tight block"
          >
            {brandName}
          </a>
          <p className="text-sm text-neutral-400 leading-relaxed">{tagline}</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">{dict.footer.shopLinks}</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <a href="/products" onClick={(e) => go(e, '/products')} className="hover:text-white transition-colors">
                {dict.shop.title}
              </a>
            </li>
            {categories.slice(0, 4).map((cat) => (
              <li key={cat.id}>
                <a
                  href={`/products?category=${cat.slug}`}
                  onClick={(e) => go(e, `/products?category=${cat.slug}`)}
                  className="hover:text-white transition-colors"
                >
                  {pickLocalized(cat.name, lang)}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-4">{dict.footer.customerCare}</h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <a href="/track" onClick={(e) => go(e, '/track')} className="hover:text-white transition-colors">
                {dict.nav.track}
              </a>
            </li>
            <li>
              <a href="/returns" onClick={(e) => go(e, '/returns')} className="hover:text-white transition-colors">
                {dict.nav.returns}
              </a>
            </li>
            <li>
              <a href="/faq" onClick={(e) => go(e, '/faq')} className="hover:text-white transition-colors">
                {dict.nav.faq}
              </a>
            </li>
            <li>
              <a href="/privacy" onClick={(e) => go(e, '/privacy')} className="hover:text-white transition-colors">
                {dict.nav.privacy}
              </a>
            </li>
            <li>
              <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-white transition-colors">
                {dict.nav.contact}
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <h3 className="text-sm font-semibold text-white mb-4">{dict.footer.contactHeading}</h3>
          {address && <p className="text-neutral-400 leading-relaxed">{address}</p>}
          {settings?.phone && (
            <p className="text-neutral-300 tabular-nums">{settings.phone}</p>
          )}
          {settings?.email && <p className="text-neutral-400">{settings.email}</p>}
          <div className="pt-2 flex items-center gap-4 text-xs text-neutral-400">
            <a href="/sitemap.xml" className="hover:text-white transition-colors">
              Sitemap
            </a>
            <span aria-hidden="true">·</span>
            <a href="/admin" onClick={(e) => go(e, '/admin')} className="hover:text-white transition-colors">
              {dict.nav.admin}
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400">
          <p>
            © {localizeDigits(new Date().getFullYear(), lang)} {brandName}. {dict.footer.rights}
          </p>
          <p>
            {dict.checkout.cod} · {dict.checkout.bkash} · {dict.checkout.nagad}
          </p>
        </div>
      </div>
    </footer>
  );
}
