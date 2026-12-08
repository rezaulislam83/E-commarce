import React, { useEffect, useState } from 'react';
import type { Product } from '../../shared/types';
import { ProductCard } from '../components/ProductCard';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../lib/api';

export function WishlistPage() {
  const { dict, wishlistIds, navigate } = useApp();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ items: Product[] }>('/api/products?limit=24')
      .then((res) => setProducts(res.items))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const saved = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="font-editorial text-3xl font-semibold text-[#141619] pb-6 border-b border-[#E4E6EB]">
        {dict.wishlist.title}
      </h1>

      {loading ? (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="aspect-[3/4] bg-[#F7F7F5] rounded-md animate-pulse" />
          ))}
        </div>
      ) : saved.length === 0 ? (
        <div className="py-20 text-center">
          <h2 className="text-xl font-semibold text-[#141619]">{dict.wishlist.emptyTitle}</h2>
          <p className="mt-2 text-sm text-[#525866]">{dict.wishlist.emptyBody}</p>
          <button
            type="button"
            onClick={() => navigate('/products')}
            className="mt-6 px-6 py-2.5 bg-[#0F4C3A] text-white text-sm font-semibold rounded-md cursor-pointer"
          >
            {dict.cart.continueShopping}
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {saved.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </main>
  );
}
