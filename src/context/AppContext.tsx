import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import bnDict from '../../locales/bn.json';
import enDict from '../../locales/en.json';
import type { Banner, CartState, Category, Lang, Product, StoreSettings } from '../../shared/types';
import { apiRequest, setApiLang } from '../lib/api';

type Dict = typeof bnDict;

const DICTS: Record<Lang, Dict> = {
  bn: bnDict,
  en: enDict,
};

const EMPTY_CART: CartState = {
  items: [],
  couponCode: null,
  subtotal: 0,
  discountAmount: 0,
  estimatedTotal: 0,
  totalItems: 0,
};

interface BootstrapPayload {
  lang: Lang;
  settings: StoreSettings;
  banners: Banner[];
  categories: Category[];
  featured: Product[];
  newArrivals: Product[];
  onSale: Product[];
  cart: CartState;
}

interface AppContextValue {
  lang: Lang;
  setLang: (next: Lang) => Promise<void>;
  dict: Dict;
  loading: boolean;
  settings: StoreSettings | null;
  banners: Banner[];
  categories: Category[];
  featured: Product[];
  newArrivals: Product[];
  onSale: Product[];
  cart: CartState;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;
  refreshBootstrap: () => Promise<void>;
  refreshCart: () => Promise<void>;
  addToCart: (productId: string, size: string, color: string, quantity?: number) => Promise<void>;
  updateCartQty: (productId: string, size: string, color: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string, size: string, color: string) => Promise<void>;
  applyCoupon: (code: string) => Promise<void>;
  removeCoupon: () => Promise<void>;
  toast: string | null;
  showToast: (msg: string) => void;
  route: string;
  navigate: (path: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function readInitialLang(): Lang {
  try {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('lang');
    if (q === 'en' || q === 'bn') return q;
    const match = document.cookie.match(/(?:^|;\s*)tg_lang=(bn|en)/);
    if (match) return match[1] as Lang;
  } catch {
    // fallback to default
  }
  return 'bn';
}

function readWishlist(): string[] {
  try {
    const raw = window.localStorage.getItem('tg_wishlist');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [onSale, setOnSale] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartState>(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState<string[]>(readWishlist);
  const [toast, setToast] = useState<string | null>(null);
  const [route, setRoute] = useState<string>(() => window.location.pathname + window.location.search);

  const dict = DICTS[lang] ?? DICTS.bn;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Keep <html lang> and API header synced
  useEffect(() => {
    document.documentElement.lang = lang;
    setApiLang(lang);
  }, [lang]);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const onPop = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname + window.location.search) {
      window.history.pushState({}, '', path);
      setRoute(path);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const data = await apiRequest<BootstrapPayload>('/api/bootstrap');
      setSettings(data.settings);
      setBanners(data.banners);
      setCategories(data.categories);
      setFeatured(data.featured);
      setNewArrivals(data.newArrivals);
      setOnSale(data.onSale);
      setCart(data.cart);
      if (data.lang && !document.cookie.includes('tg_lang=')) {
        setLangState(data.lang);
      }
    } catch (err) {
      console.error('Bootstrap error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshBootstrap();
  }, [refreshBootstrap]);

  const setLang = useCallback(async (next: Lang) => {
    setLangState(next);
    setApiLang(next);
    document.documentElement.lang = next;
    document.cookie = `tg_lang=${next}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
    try {
      await apiRequest('/api/lang', {
        method: 'POST',
        body: JSON.stringify({ lang: next }),
      });
    } catch {
      // Cookie already updated locally
    }
  }, []);

  const refreshCart = useCallback(async () => {
    const updated = await apiRequest<CartState>('/api/cart');
    setCart(updated);
  }, []);

  const addToCart = useCallback(
    async (productId: string, size: string, color: string, quantity = 1) => {
      const updated = await apiRequest<CartState>('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, size, color, quantity }),
      });
      setCart(updated);
      showToast(DICTS[lang].product.addedToCart);
    },
    [lang, showToast]
  );

  const updateCartQty = useCallback(
    async (productId: string, size: string, color: string, quantity: number) => {
      const updated = await apiRequest<CartState>('/api/cart/items', {
        method: 'PATCH',
        body: JSON.stringify({ productId, size, color, quantity }),
      });
      setCart(updated);
    },
    []
  );

  const removeFromCart = useCallback(async (productId: string, size: string, color: string) => {
    const updated = await apiRequest<CartState>('/api/cart/items', {
      method: 'DELETE',
      body: JSON.stringify({ productId, size, color }),
    });
    setCart(updated);
  }, []);

  const applyCoupon = useCallback(async (code: string) => {
    const updated = await apiRequest<CartState>('/api/cart/coupon', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
    setCart(updated);
  }, []);

  const removeCoupon = useCallback(async () => {
    const updated = await apiRequest<CartState>('/api/cart/coupon', {
      method: 'DELETE',
    });
    setCart(updated);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      try {
        window.localStorage.setItem('tg_wishlist', JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      dict,
      loading,
      settings,
      banners,
      categories,
      featured,
      newArrivals,
      onSale,
      cart,
      wishlistIds,
      toggleWishlist,
      refreshBootstrap,
      refreshCart,
      addToCart,
      updateCartQty,
      removeFromCart,
      applyCoupon,
      removeCoupon,
      toast,
      showToast,
      route,
      navigate,
    }),
    [
      lang,
      setLang,
      dict,
      loading,
      settings,
      banners,
      categories,
      featured,
      newArrivals,
      onSale,
      cart,
      wishlistIds,
      toggleWishlist,
      refreshBootstrap,
      refreshCart,
      addToCart,
      updateCartQty,
      removeFromCart,
      applyCoupon,
      removeCoupon,
      toast,
      showToast,
      route,
      navigate,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
