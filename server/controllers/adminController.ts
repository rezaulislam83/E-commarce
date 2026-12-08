import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import sharp from 'sharp';
import {
  buildOrdersCsv,
  canTransitionOrderStatus,
  determineStockAdjustment,
  isSafeUrl,
} from '../../shared/commerce';
import type { Banner, Category, Coupon, OrderStatus, Product, StoreSettings } from '../../shared/types';
import { getStore, persistStore, recordActivity } from '../config/db';
import {
  createAdminToken,
  extractBearerToken,
  getAdminFromToken,
  getServerMessage,
  revokeAdminToken,
  type RequestWithContext,
} from '../middleware/security';

const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads');

function hasEnvAdminPasscode(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

// ---------- Auth ----------

export function getAdminAuthStatus(req: Request, res: Response): void {
  const store = getStore();
  const token = extractBearerToken(req);
  const current = getAdminFromToken(token);
  const needsSetup = !hasEnvAdminPasscode() && store.admins.length === 0;

  res.json({
    needsSetup,
    authenticated: Boolean(current),
    username: current?.username ?? null,
  });
}

export async function setupFirstAdmin(req: Request, res: Response): Promise<void> {
  const ctx = req as RequestWithContext;
  const store = getStore();

  if (hasEnvAdminPasscode() || store.admins.length > 0) {
    res.status(403).json({ error: getServerMessage(ctx.lang, 'errors', 'unauthorized') });
    return;
  }

  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[a-z0-9._-]{3,32}$/.test(username) || password.length < 6) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const nowIso = new Date().toISOString();
  store.admins.push({
    id: `adm-${Date.now()}`,
    username,
    passwordHash,
    createdAt: nowIso,
    updatedAt: nowIso,
  });
  persistStore();
  recordActivity(username, 'ADMIN_SETUP', 'Admin', username, 'First-run administrator claimed');

  const token = createAdminToken(username);
  res.status(201).json({ token, username });
}

export async function adminLogin(req: Request, res: Response): Promise<void> {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (hasEnvAdminPasscode()) {
    const envUser = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase();
    const envPass = process.env.ADMIN_PASSWORD || '';
    const userBuf = Buffer.from(username);
    const expectedUserBuf = Buffer.from(envUser);
    const passBuf = Buffer.from(password);
    const expectedPassBuf = Buffer.from(envPass);
    const userMatch =
      userBuf.length === expectedUserBuf.length && crypto.timingSafeEqual(userBuf, expectedUserBuf);
    const passMatch =
      passBuf.length === expectedPassBuf.length && crypto.timingSafeEqual(passBuf, expectedPassBuf);
    if (userMatch && passMatch) {
      const token = createAdminToken(envUser);
      recordActivity(envUser, 'ADMIN_LOGIN', 'Admin', envUser, 'Signed in via env credentials');
      res.json({ token, username: envUser });
      return;
    }
  }

  const admin = store.admins.find((a) => a.username === username);
  if (!admin) {
    res.status(401).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidCredentials') });
    return;
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    res.status(401).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidCredentials') });
    return;
  }

  const token = createAdminToken(admin.username);
  recordActivity(admin.username, 'ADMIN_LOGIN', 'Admin', admin.id, 'Signed in to admin console');
  res.json({ token, username: admin.username });
}

export function adminLogout(req: Request, res: Response): void {
  const token = extractBearerToken(req);
  if (token) revokeAdminToken(token);
  res.json({ ok: true });
}

export async function changeAdminPassword(req: Request, res: Response): Promise<void> {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');

  if (newPassword.length < 6) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }

  const username = ctx.adminUser?.username || '';
  const admin = store.admins.find((a) => a.username === username);
  if (!admin) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidCredentials') });
    return;
  }

  const ok = await bcrypt.compare(currentPassword, admin.passwordHash);
  if (!ok) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'invalidCredentials') });
    return;
  }

  admin.passwordHash = await bcrypt.hash(newPassword, 10);
  admin.updatedAt = new Date().toISOString();
  persistStore();
  recordActivity(username, 'CHANGE_PASSWORD', 'Admin', admin.id, 'Admin password updated');
  res.json({ message: getServerMessage(ctx.lang, 'admin', 'savedSuccess') });
}

// ---------- Dashboard & Reports ----------

export function getDashboardStats(_req: Request, res: Response): void {
  const store = getStore();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthPrefix = now.toISOString().slice(0, 7);

  const validOrders = store.orders.filter(
    (o) => o.status !== 'Cancelled' && o.status !== 'Rejected'
  );

  const todayOrders = store.orders.filter((o) => o.createdAt.slice(0, 10) === todayStr);
  const todaySales = validOrders
    .filter((o) => o.createdAt.slice(0, 10) === todayStr)
    .reduce((sum, o) => sum + o.total, 0);
  const monthlyOrders = store.orders.filter((o) => o.createdAt.slice(0, 7) === monthPrefix);
  const monthlySales = validOrders
    .filter((o) => o.createdAt.slice(0, 7) === monthPrefix)
    .reduce((sum, o) => sum + o.total, 0);
  const pendingCount = store.orders.filter((o) => o.status === 'Pending').length;

  const salesChart: { date: string; revenue: number; orders: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000).toISOString().slice(0, 10);
    const dayValid = validOrders.filter((o) => o.createdAt.slice(0, 10) === d);
    salesChart.push({
      date: d,
      revenue: dayValid.reduce((sum, o) => sum + o.total, 0),
      orders: dayValid.length,
    });
  }

  const lowStock = store.products
    .filter((p) => p.active)
    .flatMap((p) =>
      p.variants
        .filter((v) => v.stock <= 5)
        .map((v) => ({
          productId: p.id,
          sku: p.sku,
          name: p.name,
          size: v.size,
          color: v.color,
          stock: v.stock,
        }))
    )
    .sort((a, b) => a.stock - b.stock);

  const topProducts = [...store.products]
    .sort((a, b) => b.soldCount - a.soldCount)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      soldCount: p.soldCount,
      price: p.discountPrice ?? p.price,
      image: p.images[0]?.url ?? '',
    }));

  res.json({
    metrics: {
      todayOrdersCount: todayOrders.length,
      todaySales,
      monthlyOrdersCount: monthlyOrders.length,
      monthlySales,
      pendingCount,
      totalProducts: store.products.length,
    },
    salesChart,
    lowStock,
    topProducts,
    recentOrders: store.orders.slice(0, 5),
  });
}

export function getSalesReports(req: Request, res: Response): void {
  const store = getStore();
  const from = typeof req.query.from === 'string' ? req.query.from : '';
  const to = typeof req.query.to === 'string' ? req.query.to : '';

  const filtered = store.orders.filter((o) => {
    if (o.status === 'Cancelled' || o.status === 'Rejected') return false;
    const day = o.createdAt.slice(0, 10);
    if (from && day < from) return false;
    if (to && day > to) return false;
    return true;
  });

  const byDateMap = new Map<string, { date: string; orders: number; revenue: number }>();
  const byProductMap = new Map<
    string,
    { productId: string; sku: string; name: Product['name']; units: number; revenue: number }
  >();

  for (const order of filtered) {
    const day = order.createdAt.slice(0, 10);
    const curDay = byDateMap.get(day) ?? { date: day, orders: 0, revenue: 0 };
    curDay.orders += 1;
    curDay.revenue += order.total;
    byDateMap.set(day, curDay);

    for (const item of order.items) {
      const curProd = byProductMap.get(item.productId) ?? {
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        units: 0,
        revenue: 0,
      };
      curProd.units += item.quantity;
      curProd.revenue += item.lineTotal;
      byProductMap.set(item.productId, curProd);
    }
  }

  res.json({
    byDate: Array.from(byDateMap.values()).sort((a, b) => b.date.localeCompare(a.date)),
    byProduct: Array.from(byProductMap.values()).sort((a, b) => b.revenue - a.revenue),
    totals: {
      orders: filtered.length,
      revenue: filtered.reduce((s, o) => s + o.total, 0),
    },
  });
}

// ---------- Orders ----------

export function listAdminOrders(req: Request, res: Response): void {
  const store = getStore();
  const { status = '', paymentMethod = '', search = '', from = '', to = '' } = req.query as Record<
    string,
    string
  >;

  let list = [...store.orders];
  if (status) list = list.filter((o) => o.status === status);
  if (paymentMethod) list = list.filter((o) => o.paymentMethod === paymentMethod);
  if (from) list = list.filter((o) => o.createdAt.slice(0, 10) >= from);
  if (to) list = list.filter((o) => o.createdAt.slice(0, 10) <= to);
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.transactionId.toLowerCase().includes(q)
    );
  }

  res.json({ orders: list });
}

export function updateOrderStatus(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const nextStatus = req.body?.status as OrderStatus;
  const rejectReason = String(req.body?.rejectReason || '').trim();
  const allowedStatuses: OrderStatus[] = [
    'Pending',
    'Approved',
    'Shipped',
    'Delivered',
    'Rejected',
    'Cancelled',
  ];

  if (!allowedStatuses.includes(nextStatus) || !canTransitionOrderStatus(order.status, nextStatus)) {
    res.status(400).json({ error: 'Invalid status transition' });
    return;
  }

  const movement = determineStockAdjustment(order.stockDeducted, nextStatus);
  if (movement === 'deduct') {
    for (const item of order.items) {
      const product = store.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.size === item.size && v.color === item.color);
      if (variant) variant.stock = Math.max(0, variant.stock - item.quantity);
      if (product) product.soldCount += item.quantity;
    }
    order.stockDeducted = true;
  } else if (movement === 'restore') {
    for (const item of order.items) {
      const product = store.products.find((p) => p.id === item.productId);
      const variant = product?.variants.find((v) => v.size === item.size && v.color === item.color);
      if (variant) variant.stock += item.quantity;
      if (product) product.soldCount = Math.max(0, product.soldCount - item.quantity);
    }
    order.stockDeducted = false;
  }

  const prevStatus = order.status;
  order.status = nextStatus;
  if (nextStatus === 'Rejected' || nextStatus === 'Cancelled') {
    order.rejectReason = rejectReason;
  }
  order.updatedAt = new Date().toISOString();
  persistStore();

  recordActivity(
    ctx.adminUser?.username || 'admin',
    'UPDATE_ORDER_STATUS',
    'Order',
    order.orderNumber,
    `${prevStatus} -> ${nextStatus}${rejectReason ? ` (${rejectReason})` : ''}`
  );

  res.json({ order });
}

export function updateOrderNote(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const order = store.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }
  order.adminNote = String(req.body?.adminNote || '').trim().slice(0, 500);
  order.updatedAt = new Date().toISOString();
  persistStore();
  recordActivity(
    ctx.adminUser?.username || 'admin',
    'UPDATE_ORDER_NOTE',
    'Order',
    order.orderNumber,
    'Updated admin note'
  );
  res.json({ order });
}

export function exportOrdersCsv(_req: Request, res: Response): void {
  const store = getStore();
  const csv = buildOrdersCsv(store.orders);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="taatghor-orders-${Date.now()}.csv"`);
  res.send(`\uFEFF${csv}`);
}

// ---------- Products & Image Upload ----------

export function listAdminProducts(_req: Request, res: Response): void {
  res.json({ products: getStore().products });
}

export function createProduct(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const b = req.body ?? {};
  const nameBn = String(b.name?.bn || '').trim();
  const nameEn = String(b.name?.en || '').trim();
  if (!nameBn || !b.categoryId || !Number.isFinite(Number(b.price))) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }

  const slugBase =
    (nameEn || nameBn)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `item-${Date.now()}`;
  const slug = store.products.some((p) => p.slug === slugBase)
    ? `${slugBase}-${Date.now().toString(36)}`
    : slugBase;

  const nowIso = new Date().toISOString();
  const product: Product = {
    id: `prod-${Date.now()}`,
    slug,
    sku: String(b.sku || `TG-${Date.now().toString().slice(-5)}`).trim().toUpperCase(),
    name: { bn: nameBn, en: nameEn },
    description: {
      bn: String(b.description?.bn || '').trim(),
      en: String(b.description?.en || '').trim(),
    },
    categoryId: String(b.categoryId),
    price: Math.max(0, Number(b.price)),
    discountPrice:
      b.discountPrice !== null && b.discountPrice !== '' && Number(b.discountPrice) > 0
        ? Math.max(0, Number(b.discountPrice))
        : null,
    variants: Array.isArray(b.variants)
      ? b.variants.map((v: any, idx: number) => ({
          id: v.id || `var-${Date.now()}-${idx}`,
          size: String(v.size || 'M').trim(),
          color: String(v.color || 'Default').trim(),
          colorHex: String(v.colorHex || '#141619'),
          stock: Math.max(0, parseInt(String(v.stock), 10) || 0),
        }))
      : [],
    images: Array.isArray(b.images)
      ? b.images
          .filter((img: any) => img?.url && isSafeUrl(img.url))
          .map((img: any) => ({
            url: String(img.url),
            thumbUrl: String(img.thumbUrl || img.url),
            alt: String(img.alt || nameEn || nameBn),
          }))
      : [],
    featured: Boolean(b.featured),
    active: b.active !== false,
    soldCount: 0,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  store.products.unshift(product);
  persistStore();
  recordActivity(
    ctx.adminUser?.username || 'admin',
    'CREATE_PRODUCT',
    'Product',
    product.sku,
    `Added product ${product.name.bn}`
  );
  res.status(201).json({ product });
}

export function updateProduct(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const product = store.products.find((p) => p.id === req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const b = req.body ?? {};
  if (b.name?.bn) product.name.bn = String(b.name.bn).trim();
  if (typeof b.name?.en === 'string') product.name.en = b.name.en.trim();
  if (typeof b.description?.bn === 'string') product.description.bn = b.description.bn.trim();
  if (typeof b.description?.en === 'string') product.description.en = b.description.en.trim();
  if (b.sku) product.sku = String(b.sku).trim().toUpperCase();
  if (b.categoryId) product.categoryId = String(b.categoryId);
  if (Number.isFinite(Number(b.price))) product.price = Math.max(0, Number(b.price));
  product.discountPrice =
    b.discountPrice !== null && b.discountPrice !== '' && Number(b.discountPrice) > 0
      ? Math.max(0, Number(b.discountPrice))
      : null;
  if (Array.isArray(b.variants)) {
    product.variants = b.variants.map((v: any, idx: number) => ({
      id: v.id || `var-${Date.now()}-${idx}`,
      size: String(v.size || 'M').trim(),
      color: String(v.color || 'Default').trim(),
      colorHex: String(v.colorHex || '#141619'),
      stock: Math.max(0, parseInt(String(v.stock), 10) || 0),
    }));
  }
  if (Array.isArray(b.images)) {
    product.images = b.images
      .filter((img: any) => img?.url && isSafeUrl(img.url))
      .map((img: any) => ({
        url: String(img.url),
        thumbUrl: String(img.thumbUrl || img.url),
        alt: String(img.alt || product.name.en || product.name.bn),
      }));
  }
  if (typeof b.featured === 'boolean') product.featured = b.featured;
  if (typeof b.active === 'boolean') product.active = b.active;
  product.updatedAt = new Date().toISOString();

  persistStore();
  recordActivity(
    ctx.adminUser?.username || 'admin',
    'UPDATE_PRODUCT',
    'Product',
    product.sku,
    `Updated product ${product.name.bn}`
  );
  res.json({ product });
}

export function deleteProduct(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const idx = store.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  const [removed] = store.products.splice(idx, 1);
  persistStore();
  recordActivity(
    ctx.adminUser?.username || 'admin',
    'DELETE_PRODUCT',
    'Product',
    removed.sku,
    `Deleted product ${removed.name.bn}`
  );
  res.json({ ok: true });
}

export async function uploadProductImage(req: Request, res: Response): Promise<void> {
  const ctx = req as RequestWithContext;
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'uploadFailed') });
    return;
  }

  try {
    if (!fs.existsSync(UPLOAD_DIR)) {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    }
    const id = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    const mainName = `${id}.webp`;
    const thumbName = `${id}-thumb.webp`;
    const mainPath = path.resolve(UPLOAD_DIR, mainName);
    const thumbPath = path.resolve(UPLOAD_DIR, thumbName);

    if (!mainPath.startsWith(UPLOAD_DIR + path.sep) || !thumbPath.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'uploadFailed') });
      return;
    }

    await sharp(file.buffer)
      .rotate()
      .resize({ width: 1200, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(mainPath);

    await sharp(file.buffer)
      .rotate()
      .resize({ width: 400, withoutEnlargement: true })
      .webp({ quality: 75 })
      .toFile(thumbPath);

    res.status(201).json({
      url: `/uploads/${mainName}`,
      thumbUrl: `/uploads/${thumbName}`,
    });
  } catch {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'uploadFailed') });
  }
}

// ---------- Categories ----------

export function listAdminCategories(_req: Request, res: Response): void {
  res.json({ categories: getStore().categories });
}

export function createCategory(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const b = req.body ?? {};
  const nameBn = String(b.name?.bn || '').trim();
  const nameEn = String(b.name?.en || '').trim();
  if (!nameBn) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }
  const slug =
    (nameEn || nameBn)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `cat-${Date.now()}`;

  const cat: Category = {
    id: `cat-${Date.now()}`,
    slug,
    name: { bn: nameBn, en: nameEn },
    description: {
      bn: String(b.description?.bn || '').trim(),
      en: String(b.description?.en || '').trim(),
    },
    active: b.active !== false,
    sortOrder: store.categories.length + 1,
    createdAt: new Date().toISOString(),
  };
  store.categories.push(cat);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'CREATE_CATEGORY', 'Category', cat.id, nameBn);
  res.status(201).json({ category: cat });
}

export function updateCategory(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const cat = store.categories.find((c) => c.id === req.params.id);
  if (!cat) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  const b = req.body ?? {};
  if (b.name?.bn) cat.name.bn = String(b.name.bn).trim();
  if (typeof b.name?.en === 'string') cat.name.en = b.name.en.trim();
  if (typeof b.description?.bn === 'string') cat.description.bn = b.description.bn.trim();
  if (typeof b.description?.en === 'string') cat.description.en = b.description.en.trim();
  if (typeof b.active === 'boolean') cat.active = b.active;
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'UPDATE_CATEGORY', 'Category', cat.id, cat.name.bn);
  res.json({ category: cat });
}

export function deleteCategory(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const idx = store.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  const [removed] = store.categories.splice(idx, 1);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'DELETE_CATEGORY', 'Category', removed.id, removed.name.bn);
  res.json({ ok: true });
}

// ---------- Coupons ----------

export function listAdminCoupons(_req: Request, res: Response): void {
  res.json({ coupons: getStore().coupons });
}

export function createCoupon(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const b = req.body ?? {};
  const code = String(b.code || '').trim().toUpperCase();
  if (!code || !Number.isFinite(Number(b.value))) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }
  const coupon: Coupon = {
    id: `cpn-${Date.now()}`,
    code,
    type: b.type === 'fixed' ? 'fixed' : 'percentage',
    value: Math.max(0, Number(b.value)),
    minOrderAmount: Math.max(0, Number(b.minOrderAmount) || 0),
    usageLimit: Math.max(0, parseInt(String(b.usageLimit), 10) || 0),
    usedCount: 0,
    expiresAt: b.expiresAt ? new Date(b.expiresAt).toISOString() : '2028-12-31T23:59:59.000Z',
    active: b.active !== false,
    createdAt: new Date().toISOString(),
  };
  store.coupons.unshift(coupon);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'CREATE_COUPON', 'Coupon', coupon.code, `Created ${coupon.code}`);
  res.status(201).json({ coupon });
}

export function updateCoupon(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const coupon = store.coupons.find((c) => c.id === req.params.id);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found' });
    return;
  }
  const b = req.body ?? {};
  if (b.code) coupon.code = String(b.code).trim().toUpperCase();
  if (b.type === 'fixed' || b.type === 'percentage') coupon.type = b.type;
  if (Number.isFinite(Number(b.value))) coupon.value = Math.max(0, Number(b.value));
  if (Number.isFinite(Number(b.minOrderAmount))) coupon.minOrderAmount = Math.max(0, Number(b.minOrderAmount));
  if (Number.isFinite(Number(b.usageLimit))) coupon.usageLimit = Math.max(0, Number(b.usageLimit));
  if (b.expiresAt) coupon.expiresAt = new Date(b.expiresAt).toISOString();
  if (typeof b.active === 'boolean') coupon.active = b.active;
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'UPDATE_COUPON', 'Coupon', coupon.code, `Updated ${coupon.code}`);
  res.json({ coupon });
}

export function deleteCoupon(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const idx = store.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Coupon not found' });
    return;
  }
  const [removed] = store.coupons.splice(idx, 1);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'DELETE_COUPON', 'Coupon', removed.code, `Deleted ${removed.code}`);
  res.json({ ok: true });
}

// ---------- Banners ----------

export function listAdminBanners(_req: Request, res: Response): void {
  res.json({ banners: getStore().banners });
}

export function createBanner(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const b = req.body ?? {};
  if (!b.title?.bn || !b.image || !isSafeUrl(b.image)) {
    res.status(400).json({ error: getServerMessage(ctx.lang, 'errors', 'requiredField') });
    return;
  }
  const banner: Banner = {
    id: `ban-${Date.now()}`,
    title: { bn: String(b.title.bn).trim(), en: String(b.title.en || '').trim() },
    subtitle: { bn: String(b.subtitle?.bn || '').trim(), en: String(b.subtitle?.en || '').trim() },
    ctaText: {
      bn: String(b.ctaText?.bn || 'কালেকশন দেখুন').trim(),
      en: String(b.ctaText?.en || 'Explore Collection').trim(),
    },
    link: isSafeUrl(b.link) ? String(b.link) : '/products',
    image: String(b.image),
    active: b.active !== false,
    sortOrder: store.banners.length + 1,
  };
  store.banners.push(banner);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'CREATE_BANNER', 'Banner', banner.id, banner.title.bn);
  res.status(201).json({ banner });
}

export function updateBanner(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const banner = store.banners.find((x) => x.id === req.params.id);
  if (!banner) {
    res.status(404).json({ error: 'Banner not found' });
    return;
  }
  const b = req.body ?? {};
  if (b.title?.bn) banner.title.bn = String(b.title.bn).trim();
  if (typeof b.title?.en === 'string') banner.title.en = b.title.en.trim();
  if (typeof b.subtitle?.bn === 'string') banner.subtitle.bn = b.subtitle.bn.trim();
  if (typeof b.subtitle?.en === 'string') banner.subtitle.en = b.subtitle.en.trim();
  if (b.link && isSafeUrl(b.link)) banner.link = String(b.link);
  if (b.image && isSafeUrl(b.image)) banner.image = String(b.image);
  if (typeof b.active === 'boolean') banner.active = b.active;
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'UPDATE_BANNER', 'Banner', banner.id, banner.title.bn);
  res.json({ banner });
}

export function deleteBanner(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const idx = store.banners.findIndex((x) => x.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Banner not found' });
    return;
  }
  const [removed] = store.banners.splice(idx, 1);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'DELETE_BANNER', 'Banner', removed.id, removed.title.bn);
  res.json({ ok: true });
}

// ---------- Reviews ----------

export function listAdminReviews(_req: Request, res: Response): void {
  const store = getStore();
  const reviews = store.reviews.map((r) => {
    const product = store.products.find((p) => p.id === r.productId);
    return { ...r, productName: product?.name ?? { bn: r.productId, en: r.productId } };
  });
  res.json({ reviews });
}

export function approveReview(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const review = store.reviews.find((r) => r.id === req.params.id);
  if (!review) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  review.approved = Boolean(req.body?.approved ?? true);
  persistStore();
  recordActivity(
    ctx.adminUser?.username || 'admin',
    'MODERATE_REVIEW',
    'Review',
    review.id,
    review.approved ? 'Approved review' : 'Hidden review'
  );
  res.json({ review });
}

export function deleteReview(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const idx = store.reviews.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Review not found' });
    return;
  }
  const [removed] = store.reviews.splice(idx, 1);
  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'DELETE_REVIEW', 'Review', removed.id, 'Deleted review');
  res.json({ ok: true });
}

// ---------- Settings & Logs ----------

export function getAdminSettings(_req: Request, res: Response): void {
  res.json({ settings: getStore().settings });
}

export function updateAdminSettings(req: Request, res: Response): void {
  const ctx = req as RequestWithContext;
  const store = getStore();
  const b = req.body as Partial<StoreSettings>;

  store.settings = {
    ...store.settings,
    shopName: {
      bn: String(b.shopName?.bn ?? store.settings.shopName.bn).trim(),
      en: String(b.shopName?.en ?? store.settings.shopName.en).trim(),
    },
    tagline: {
      bn: String(b.tagline?.bn ?? store.settings.tagline.bn).trim(),
      en: String(b.tagline?.en ?? store.settings.tagline.en).trim(),
    },
    logoText: {
      bn: String(b.logoText?.bn ?? b.shopName?.bn ?? store.settings.logoText.bn).trim(),
      en: String(b.logoText?.en ?? b.shopName?.en ?? store.settings.logoText.en).trim(),
    },
    phone: String(b.phone ?? store.settings.phone).trim(),
    email: String(b.email ?? store.settings.email).trim(),
    address: {
      bn: String(b.address?.bn ?? store.settings.address.bn).trim(),
      en: String(b.address?.en ?? store.settings.address.en).trim(),
    },
    bkashNumber: String(b.bkashNumber ?? store.settings.bkashNumber).trim(),
    nagadNumber: String(b.nagadNumber ?? store.settings.nagadNumber).trim(),
    deliveryInsideDhaka: Math.max(0, Number(b.deliveryInsideDhaka ?? store.settings.deliveryInsideDhaka) || 0),
    deliveryOutsideDhaka: Math.max(0, Number(b.deliveryOutsideDhaka ?? store.settings.deliveryOutsideDhaka) || 0),
    freeDeliveryThreshold: Math.max(
      0,
      Number(b.freeDeliveryThreshold ?? store.settings.freeDeliveryThreshold) || 0
    ),
    whatsappNumber: String(b.whatsappNumber ?? store.settings.whatsappNumber).trim(),
    messengerUrl:
      b.messengerUrl && isSafeUrl(b.messengerUrl) ? b.messengerUrl.trim() : store.settings.messengerUrl,
    facebookUrl:
      b.facebookUrl && isSafeUrl(b.facebookUrl) ? b.facebookUrl.trim() : store.settings.facebookUrl,
    instagramUrl:
      b.instagramUrl && isSafeUrl(b.instagramUrl) ? b.instagramUrl.trim() : store.settings.instagramUrl,
    defaultLang: b.defaultLang === 'en' ? 'en' : 'bn',
  };

  persistStore();
  recordActivity(ctx.adminUser?.username || 'admin', 'UPDATE_SETTINGS', 'Setting', 'store', 'Updated store settings');
  res.json({ settings: store.settings, message: getServerMessage(ctx.lang, 'admin', 'savedSuccess') });
}

export function listActivityLogs(_req: Request, res: Response): void {
  res.json({ logs: getStore().activityLogs.slice(0, 150) });
}
