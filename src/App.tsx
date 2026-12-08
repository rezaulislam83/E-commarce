import React, { useEffect } from 'react';
import { pickLocalized } from '../shared/commerce';
import { FloatingSupport } from './components/FloatingSupport';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AppProvider, useApp } from './context/AppContext';
import { AdminPage } from './pages/AdminPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { HomePage } from './pages/HomePage';
import { OrderSuccessPage } from './pages/OrderSuccessPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ShopPage } from './pages/ShopPage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  NotFoundPage,
  PolicyPage,
} from './pages/StaticPages';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { WishlistPage } from './pages/WishlistPage';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-3">
          <p className="font-mono-num text-sm font-semibold text-[#B91C1C]">500</p>
          <h1 className="text-2xl font-semibold text-[#141619]">Something Went Wrong</h1>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 bg-[#0F4C3A] text-white text-sm rounded-md cursor-pointer"
          >
            Reload
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

function AppRoutes() {
  const { lang, dict, settings, route, toast } = useApp();
  const pathname = route.split('?')[0];
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');

  // Dynamic per-page SEO title & Open Graph meta
  useEffect(() => {
    const brand = settings ? pickLocalized(settings.shopName, lang) : dict.brand.name;
    const tagline = settings ? pickLocalized(settings.tagline, lang) : dict.brand.tagline;
    let pageTitle = `${brand} — ${tagline}`;
    if (pathname === '/products') pageTitle = `${dict.shop.title} | ${brand}`;
    else if (pathname === '/cart') pageTitle = `${dict.cart.title} | ${brand}`;
    else if (pathname === '/checkout') pageTitle = `${dict.checkout.title} | ${brand}`;
    else if (pathname === '/track') pageTitle = `${dict.track.title} | ${brand}`;
    else if (pathname === '/wishlist') pageTitle = `${dict.wishlist.title} | ${brand}`;
    else if (isAdmin) pageTitle = `${dict.admin.panelTitle} | ${brand}`;

    document.title = pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', tagline);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', pageTitle);

    const origin = window.location.origin;
    const alternates: [string, string][] = [
      ['bn', `${origin}${pathname}?lang=bn`],
      ['en', `${origin}${pathname}?lang=en`],
      ['x-default', `${origin}${pathname}?lang=bn`],
    ];
    for (const [hreflang, href] of alternates) {
      let link = document.querySelector(`link[rel="alternate"][hreflang="${hreflang}"]`);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'alternate');
        link.setAttribute('hreflang', hreflang);
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    }
  }, [lang, dict, settings, pathname, isAdmin]);

  if (isAdmin) {
    return (
      <>
        <AdminPage />
        {toast && (
          <div
            role="status"
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#141619] text-white text-xs font-medium rounded-md shadow-lg no-print"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  let content: React.ReactNode = <NotFoundPage />;
  if (pathname === '/' || pathname === '') {
    content = <HomePage />;
  } else if (pathname === '/products') {
    content = <ShopPage />;
  } else if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.slice('/product/'.length));
    content = <ProductDetailPage slug={slug} />;
  } else if (pathname === '/cart') {
    content = <CartPage />;
  } else if (pathname === '/wishlist') {
    content = <WishlistPage />;
  } else if (pathname === '/checkout') {
    content = <CheckoutPage />;
  } else if (pathname.startsWith('/order-success/')) {
    const orderNumber = decodeURIComponent(pathname.slice('/order-success/'.length));
    content = <OrderSuccessPage orderNumber={orderNumber} />;
  } else if (pathname === '/track') {
    content = <TrackOrderPage />;
  } else if (pathname === '/about') {
    content = <AboutPage />;
  } else if (pathname === '/contact') {
    content = <ContactPage />;
  } else if (pathname === '/returns') {
    content = <PolicyPage kind="returns" />;
  } else if (pathname === '/privacy') {
    content = <PolicyPage kind="privacy" />;
  } else if (pathname === '/faq') {
    content = <FaqPage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#141619]">
      <Navbar />
      <div className="flex-1">{content}</div>
      <Footer />
      <FloatingSupport />
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#141619] text-white text-xs font-medium rounded-md shadow-lg no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </ErrorBoundary>
  );
}
