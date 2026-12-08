import type { Request, Response } from 'express';
import {
  calculateDeliveryCharge,
  evaluateCoupon,
  getEffectivePrice,
  isValidBdPhone,
  normalizeBdPhone,
} from '../../shared/commerce';
import type {
  CartItem,
  CartState,
  DeliveryZone,
  HydratedCartItem,
  Lang,
  Order,
  OrderItem,
  PaymentMethod,
} from '../../shared/types';
import { getStore, persistStore } from '../config/db';
import {
  clearCartSession,
  getOrCreateCartSession,
  getServerMessage,
  setCookieSafe,
  type RequestWithContext,
} from '../middleware/security';

function hydrateCart(items: CartItem[], couponCode: string | null): CartState {
  const store = getStore();
  const hydrated: HydratedCartItem[] = [];
  let subtotal = 0;

  for (const item of items) {
    const product = store.products.find((p) => p.id === item.productId && p.active);
    if (!product) continue;
    const variant = product.variants.find(
      (v) => v.size === item.size && v.color === item.color
    );
    if (!variant) continue;
    const qty = Math.max(1, Math.min(item.quantity, Math.max(1, variant.stock)));
    const unitPrice = getEffectivePrice(product);
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    hydrated.push({
      productId: product.id,
      size: item.size,
      color: item.color,
      quantity: qty,
      product,
      unitPrice,
      lineTotal,
      availableStock: variant.stock,
    });
  }

  let discountAmount = 0;
  let validCouponCode: string | null = null;
  if (couponCode) {
    const coupon = store.coupons.find(
      (c) => c.code.toUpperCase() === couponCode.toUpperCase()
    );
    const evalRes = evaluateCoupon(coupon, subtotal);
    if (evalRes.valid && coupon) {
      discountAmount = evalRes.discount;
      validCouponCode = coupon.code;
    }
  }

  return {
    items: hydrated,
    couponCode: validCouponCode,
    subtotal,
    discountAmount,
    estimatedTotal: Math.max(0, subtotal - discountAmount),
    totalItems: hydrated.reduce((acc, i) => acc + i.quantity, 0),
  };
}

export function getBootstrap(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const { session } = getOrCreateCartSession(req, res);

  const activeProducts = store.products.filter((p) => p.active);
  const featured = activeProducts.filter((p) => p.featured).slice(0, 6);
  const newArrivals = [...activeProducts]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);
  const onSale = activeProducts
    .filter((p) => p.discountPrice !== null && p.discountPrice < p.price)
    .slice(0, 6);

  res.json({
    lang: ctx.lang,
    settings: store.settings,
    banners: store.banners
      .filter((b) => b.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    categories: store.categories
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    featured,
    newArrivals,
    onSale,
    cart: hydrateCart(session.items, session.couponCode),
  });
}

export function setLanguage(req: Request, res: Response): void {
  const requested: Lang = req.body?.lang === 'en' ? 'en' : 'bn';
  setCookieSafe(res, 'tg_lang', requested, 30 * 24 * 60 * 60 * 1000);
  res.json({ lang: requested });
}

export function listProducts(req: Request, res: Response): void {
  const store = getStore();
  const {
    category = '',
    size = '',
    color = '',
    search = '',
    minPrice = '',
    maxPrice = '',
    discountOnly = '',
    sort = 'newest',
    page = '1',
    limit = '12',
  } = req.query as Record<string, string>;

  let list = store.products.filter((p) => p.active);

  if (category) {
    const cat = store.categories.find((c) => c.slug === category || c.id === category);
    list = cat ? list.filter((p) => p.categoryId === cat.id) : [];
  }

  if (size) {
    list = list.filter((p) =>
      p.variants.some((v) => v.size.toLowerCase() === size.toLowerCase() && v.stock > 0)
    );
  }

  if (color) {
    list = list.filter((p) =>
      p.variants.some((v) => v.color.toLowerCase() === color.toLowerCase())
    );
  }

  if (discountOnly === 'true') {
    list = list.filter((p) => p.discountPrice !== null && p.discountPrice < p.price);
  }

  const minP = Number(minPrice);
  if (minPrice !== '' && Number.isFinite(minP)) {
    list = list.filter((p) => getEffectivePrice(p) >= minP);
  }

  const maxP = Number(maxPrice);
  if (maxPrice !== '' && Number.isFinite(maxP)) {
    list = list.filter((p) => getEffectivePrice(p) <= maxP);
  }

  const q = search.trim().toLowerCase();
  if (q) {
    list = list.filter(
      (p) =>
        p.name.bn.toLowerCase().includes(q) ||
        p.name.en.toLowerCase().includes(q) ||
        p.description.bn.toLowerCase().includes(q) ||
        p.description.en.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }

  switch (sort) {
    case 'price_asc':
      list.sort((a, b) => getEffectivePrice(a) - getEffectivePrice(b));
      break;
    case 'price_desc':
      list.sort((a, b) => getEffectivePrice(b) - getEffectivePrice(a));
      break;
    case 'popular':
      list.sort((a, b) => b.soldCount - a.soldCount);
      break;
    default:
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const allActive = store.products.filter((p) => p.active);
  const availableSizes = Array.from(new Set(allActive.flatMap((p) => p.variants.map((v) => v.size))));
  const availableColors = Array.from(new Set(allActive.flatMap((p) => p.variants.map((v) => v.color))));

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = Math.min(24, Math.max(1, parseInt(limit, 10) || 12));
  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const items = list.slice((pageNum - 1) * pageSize, pageNum * pageSize);

  res.json({
    items,
    pagination: { page: pageNum, limit: pageSize, total, totalPages },
    facets: { sizes: availableSizes, colors: availableColors },
  });
}

export function getProductDetail(req: Request, res: Response): void {
  const store = getStore();
  const slugOrId = req.params.slug;
  const product = store.products.find(
    (p) => p.active && (p.slug === slugOrId || p.id === slugOrId)
  );
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const category = store.categories.find((c) => c.id === product.categoryId) ?? null;
  const reviews = store.reviews
    .filter((r) => r.productId === product.id && r.approved)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const related = store.products
    .filter((p) => p.active && p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 4);

  const fallbackRelated =
    related.length >= 3
      ? related
      : [
          ...related,
          ...store.products
            .filter(
              (p) => p.active && p.id !== product.id && !related.some((r) => r.id === p.id)
            )
            .slice(0, 4 - related.length),
        ];

  const averageRating =
    reviews.length > 0
      ? Number((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1))
      : 0;

  res.json({ product, category, reviews, averageRating, related: fallbackRelated });
}

export function getCart(req: Request, res: Response): void {
  const { session } = getOrCreateCartSession(req, res);
  res.json(hydrateCart(session.items, session.couponCode));
}

export function addCartItem(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const { session } = getOrCreateCartSession(req, res);
  const { productId, size, color, quantity = 1 } = req.body ?? {};

  const product = store.products.find((p) => p.id === productId && p.active);
  if (!product) {
    res.status(404).json({ error: getServerMessage(ctx.lang, 'errors', 'notFoundTitle') });
    return;
  }

  const variant = product.variants.find((v) => v.size === size && v.color === color);
  if (!variant || variant.stock <= 0) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'outOfStock') });
    return;
  }

  const qty = Math.max(1, parseInt(String(quantity), 10) || 1);
  const existing = session.items.find(
    (i) => i.productId === productId && i.size === size && i.color === color
  );
  const nextQty = (existing ? existing.quantity : 0) + qty;

  if (nextQty > variant.stock) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'insufficientStock') });
    return;
  }

  if (existing) {
    existing.quantity = nextQty;
  } else {
    session.items.push({ productId, size, color, quantity: qty });
  }

  res.json(hydrateCart(session.items, session.couponCode));
}

export function updateCartItem(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const { session } = getOrCreateCartSession(req, res);
  const { productId, size, color, quantity } = req.body ?? {};
  const qty = parseInt(String(quantity), 10);

  if (!Number.isFinite(qty) || qty <= 0) {
    session.items = session.items.filter(
      (i) => !(i.productId === productId && i.size === size && i.color === color)
    );
    res.json(hydrateCart(session.items, session.couponCode));
    return;
  }

  const product = store.products.find((p) => p.id === productId && p.active);
  const variant = product?.variants.find((v) => v.size === size && v.color === color);
  if (!variant || qty > variant.stock) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'insufficientStock') });
    return;
  }

  const target = session.items.find(
    (i) => i.productId === productId && i.size === size && i.color === color
  );
  if (target) {
    target.quantity = qty;
  }

  res.json(hydrateCart(session.items, session.couponCode));
}

export function removeCartItem(req: Request, res: Response): void {
  const { session } = getOrCreateCartSession(req, res);
  const { productId, size, color } = req.body ?? {};
  session.items = session.items.filter(
    (i) => !(i.productId === productId && i.size === size && i.color === color)
  );
  res.json(hydrateCart(session.items, session.couponCode));
}

export function applyCartCoupon(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const { session } = getOrCreateCartSession(req, res);
  const code = String(req.body?.code || '').trim().toUpperCase();

  const currentCart = hydrateCart(session.items, null);
  const coupon = store.coupons.find((c) => c.code.toUpperCase() === code);
  const check = evaluateCoupon(coupon, currentCart.subtotal);

  if (!check.valid || !coupon) {
    const errKey = check.errorKey ?? 'invalidCoupon';
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', errKey) });
    return;
  }

  session.couponCode = coupon.code;
  res.json(hydrateCart(session.items, session.couponCode));
}

export function removeCartCoupon(req: Request, res: Response): void {
  const { session } = getOrCreateCartSession(req, res);
  session.couponCode = null;
  res.json(hydrateCart(session.items, null));
}

export function placeOrder(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const { id: sid, session } = getOrCreateCartSession(req, res);

  const {
    customerName = '',
    phone = '',
    address = '',
    district = '',
    deliveryZone = 'inside_dhaka',
    note = '',
    paymentMethod = 'COD',
    transactionId = '',
    senderNumber = '',
  } = req.body ?? {};

  const trimmedName = String(customerName).trim();
  const normalizedPhone = normalizeBdPhone(phone);
  const trimmedAddress = String(address).trim();
  const trimmedDistrict = String(district).trim();
  const zone: DeliveryZone = deliveryZone === 'outside_dhaka' ? 'outside_dhaka' : 'inside_dhaka';
  const method: PaymentMethod =
    paymentMethod === 'bKash' || paymentMethod === 'Nagad' ? paymentMethod : 'COD';

  if (!trimmedName || !trimmedAddress || !trimmedDistrict) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }
  if (!isValidBdPhone(normalizedPhone)) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidPhone') });
    return;
  }
  if (method !== 'COD') {
    const trx = String(transactionId).trim();
    const sender = normalizeBdPhone(senderNumber);
    if (!trx || !isValidBdPhone(sender)) {
      res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'trxRequired') });
      return;
    }
  }

  const cart = hydrateCart(session.items, session.couponCode);
  if (cart.items.length === 0) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'cart', 'emptyTitle') });
    return;
  }

  const orderItems: OrderItem[] = [];
  for (const item of cart.items) {
    const product = store.products.find((p) => p.id === item.productId && p.active);
    const variant = product?.variants.find((v) => v.size === item.size && v.color === item.color);
    if (!product || !variant || variant.stock < item.quantity) {
      res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'insufficientStock') });
      return;
    }
    orderItems.push({
      productId: product.id,
      productSlug: product.slug,
      sku: product.sku,
      name: product.name,
      image: product.images[0]?.url ?? '',
      size: item.size,
      color: item.color,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    });
  }

  let discountAmount = 0;
  let usedCouponCode: string | null = null;
  if (cart.couponCode) {
    const coupon = store.coupons.find((c) => c.code === cart.couponCode);
    const check = evaluateCoupon(coupon, cart.subtotal);
    if (check.valid && coupon) {
      discountAmount = check.discount;
      usedCouponCode = coupon.code;
      coupon.usedCount += 1;
    }
  }

  const netSubtotal = Math.max(0, cart.subtotal - discountAmount);
  const deliveryCharge = calculateDeliveryCharge(zone, netSubtotal, store.settings);
  const total = netSubtotal + deliveryCharge;

  const seq = 1001 + store.orders.length;
  const orderNumber = `TG-${new Date().getFullYear()}-${seq}`;
  const nowIso = new Date().toISOString();

  const order: Order = {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderNumber,
    customerName: trimmedName.slice(0, 120),
    phone: normalizedPhone,
    address: trimmedAddress.slice(0, 300),
    district: trimmedDistrict.slice(0, 80),
    deliveryZone: zone,
    note: String(note).trim().slice(0, 300),
    paymentMethod: method,
    transactionId: method === 'COD' ? '' : String(transactionId).trim().slice(0, 64),
    senderNumber: method === 'COD' ? '' : normalizeBdPhone(senderNumber),
    items: orderItems,
    subtotal: cart.subtotal,
    discountAmount,
    couponCode: usedCouponCode,
    deliveryCharge,
    total,
    status: 'Pending',
    stockDeducted: false,
    rejectReason: '',
    adminNote: '',
    lang: ctx.lang,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.orders.unshift(order);
  persistStore();
  clearCartSession(sid);

  res.status(201).json({ order });
}

export function getOrderSummary(req: Request, res: Response): void {
  const store = getStore();
  const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
  const order = store.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  res.json({ order });
}

export function trackOrder(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const orderNumber = String(req.body?.orderNumber || '').trim().toUpperCase();
  const phone = normalizeBdPhone(req.body?.phone || '');

  if (!orderNumber || !isValidBdPhone(phone)) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidPhone') });
    return;
  }

  const order = store.orders.find(
    (o) => o.orderNumber.toUpperCase() === orderNumber && normalizeBdPhone(o.phone) === phone
  );

  if (!order) {
    res.status(404).json({ error: getServerMessage(ctx.lang, 'errors', 'orderNotFound') });
    return;
  }

  res.json({ order });
}

export function submitReview(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const { productId, orderNumber, phone, customerName, rating, comment } = req.body ?? {};

  const normalizedPhone = normalizeBdPhone(phone || '');
  const cleanOrderNumber = String(orderNumber || '').trim().toUpperCase();
  const cleanComment = String(comment || '').trim();
  const cleanName = String(customerName || '').trim();
  const numericRating = Math.min(5, Math.max(1, parseInt(String(rating), 10) || 5));

  if (!productId || !cleanOrderNumber || !cleanComment || !isValidBdPhone(normalizedPhone)) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }

  const order = store.orders.find(
    (o) =>
      o.orderNumber.toUpperCase() === cleanOrderNumber &&
      normalizeBdPhone(o.phone) === normalizedPhone &&
      o.status === 'Delivered'
  );

  if (!order) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'reviewRequiresDelivered') });
    return;
  }

  const review = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: String(productId),
    orderNumber: order.orderNumber,
    phone: normalizedPhone,
    customerName: cleanName || order.customerName,
    rating: numericRating,
    comment: cleanComment.slice(0, 600),
    approved: false,
    createdAt: new Date().toISOString(),
  };

  store.reviews.unshift(review);
  persistStore();

  res.status(201).json({
    review,
    message: getServerMessage(ctx.lang, 'product', 'reviewSubmitted'),
  });
}

export function submitContactMessage(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const name = String(req.body?.name || '').trim();
  const phone = normalizeBdPhone(req.body?.phone || '');
  const message = String(req.body?.message || '').trim();

  if (!name || !message) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }
  if (!isValidBdPhone(phone)) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidPhone') });
    return;
  }

  store.contactMessages.unshift({
    id: `msg-${Date.now()}`,
    name: name.slice(0, 120),
    phone,
    message: message.slice(0, 1000),
    createdAt: new Date().toISOString(),
  });
  persistStore();

  res.status(201).json({ message: getServerMessage(ctx.lang, 'static', 'contactSent') });
}
