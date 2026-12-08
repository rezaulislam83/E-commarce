import type {
  BilingualText,
  Coupon,
  DeliveryZone,
  Lang,
  Order,
  OrderStatus,
  Product,
  StoreSettings,
} from './types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

/**
 * Convert ASCII digits to Bengali numerals when lang === 'bn'.
 */
export function localizeDigits(value: string | number, lang: Lang): string {
  const str = String(value);
  if (lang !== 'bn') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

/**
 * Format integer/decimal amount with South Asian grouping and ৳ symbol.
 */
export function formatPrice(amount: number, lang: Lang): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = new Intl.NumberFormat('en-IN').format(Math.abs(rounded));
  const sign = rounded < 0 ? '-' : '';
  return `${sign}৳ ${localizeDigits(formatted, lang)}`;
}

/**
 * Format plain count or integer in the active language digits.
 */
export function formatNumber(num: number, lang: Lang): string {
  const formatted = new Intl.NumberFormat('en-IN').format(num);
  return localizeDigits(formatted, lang);
}

/**
 * Format ISO date string in Bengali or English with localized digits.
 */
export function formatDate(isoString: string, lang: Lang, includeTime = false): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const options: Intl.DateTimeFormatOptions = includeTime
    ? { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { year: 'numeric', month: 'short', day: 'numeric' };
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';
  return localizeDigits(new Intl.DateTimeFormat(locale, options).format(date), lang);
}

/**
 * Pick localized text; if English is requested but blank, fall back to Bangla.
 */
export function pickLocalized(text: BilingualText | undefined | null, lang: Lang): string {
  if (!text) return '';
  if (lang === 'en') {
    const enVal = text.en?.trim();
    return enVal ? enVal : text.bn || '';
  }
  const bnVal = text.bn?.trim();
  return bnVal ? bnVal : text.en || '';
}

/**
 * Normalize and validate Bangladesh mobile numbers (013-019XXXXXXXX).
 */
export function normalizeBdPhone(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[\s-]/g, '')
    .replace(/^\+?88/, '');
  return cleaned;
}

export function isValidBdPhone(raw: string): boolean {
  const normalized = normalizeBdPhone(raw);
  return /^01[3-9]\d{8}$/.test(normalized);
}

/**
 * Compute effective unit price for a product.
 */
export function getEffectivePrice(product: Pick<Product, 'price' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice === 'number' &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return product.discountPrice;
  }
  return product.price;
}

/**
 * Compute discount percentage for display.
 */
export function getDiscountPercent(product: Pick<Product, 'price' | 'discountPrice'>): number {
  const effective = getEffectivePrice(product);
  if (effective >= product.price || product.price <= 0) return 0;
  return Math.round(((product.price - effective) / product.price) * 100);
}

/**
 * Validate and calculate coupon discount amount.
 */
export function evaluateCoupon(
  coupon: Coupon | undefined | null,
  subtotal: number,
  now: Date = new Date()
): { valid: boolean; discount: number; errorKey?: 'invalidCoupon' | 'couponMinOrder' } {
  if (!coupon || !coupon.active) {
    return { valid: false, discount: 0, errorKey: 'invalidCoupon' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { valid: false, discount: 0, errorKey: 'invalidCoupon' };
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, errorKey: 'invalidCoupon' };
  }
  if (subtotal < coupon.minOrderAmount) {
    return { valid: false, discount: 0, errorKey: 'couponMinOrder' };
  }

  let discount = 0;
  if (coupon.type === 'percentage') {
    discount = Math.round((subtotal * Math.min(100, Math.max(0, coupon.value))) / 100);
  } else {
    discount = Math.round(Math.max(0, coupon.value));
  }
  discount = Math.min(discount, subtotal);
  return { valid: true, discount };
}

/**
 * Calculate delivery charge given zone, discounted subtotal, and store settings.
 */
export function calculateDeliveryCharge(
  zone: DeliveryZone,
  netSubtotal: number,
  settings: Pick<StoreSettings, 'deliveryInsideDhaka' | 'deliveryOutsideDhaka' | 'freeDeliveryThreshold'>
): number {
  if (settings.freeDeliveryThreshold > 0 && netSubtotal >= settings.freeDeliveryThreshold) {
    return 0;
  }
  return zone === 'inside_dhaka'
    ? Math.max(0, settings.deliveryInsideDhaka)
    : Math.max(0, settings.deliveryOutsideDhaka);
}

/**
 * Determine stock movement when transitioning an order status.
 * - Approving an order that hasn't deducted stock yet returns 'deduct'.
 * - Cancelling/Rejecting an order whose stock was already deducted returns 'restore'.
 */
export function determineStockAdjustment(
  currentStockDeducted: boolean,
  nextStatus: OrderStatus
): 'deduct' | 'restore' | 'none' {
  if ((nextStatus === 'Approved' || nextStatus === 'Shipped' || nextStatus === 'Delivered') && !currentStockDeducted) {
    return 'deduct';
  }
  if ((nextStatus === 'Cancelled' || nextStatus === 'Rejected') && currentStockDeducted) {
    return 'restore';
  }
  return 'none';
}

/**
 * Validate allowed order status transitions.
 */
export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  const allowed: Record<OrderStatus, OrderStatus[]> = {
    Pending: ['Approved', 'Rejected', 'Cancelled'],
    Approved: ['Shipped', 'Delivered', 'Cancelled'],
    Shipped: ['Delivered', 'Cancelled'],
    Delivered: [],
    Rejected: [],
    Cancelled: [],
  };
  return allowed[from]?.includes(to) ?? false;
}

/**
 * Escape a CSV value safely, preventing spreadsheet formula injection.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Build CSV content for orders export.
 */
export function buildOrdersCsv(orders: Order[]): string {
  const headers = [
    'OrderNumber',
    'Date',
    'CustomerName',
    'Phone',
    'District',
    'DeliveryZone',
    'PaymentMethod',
    'TransactionId',
    'Subtotal',
    'Discount',
    'DeliveryCharge',
    'Total',
    'Status',
    'CouponCode',
    'Items',
  ];
  const rows = orders.map((o) => [
    o.orderNumber,
    o.createdAt,
    o.customerName,
    o.phone,
    o.district,
    o.deliveryZone,
    o.paymentMethod,
    o.transactionId,
    o.subtotal,
    o.discountAmount,
    o.deliveryCharge,
    o.total,
    o.status,
    o.couponCode ?? '',
    o.items.map((i) => `${i.sku} (${i.size}/${i.color}) x${i.quantity}`).join('; '),
  ]);
  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * Validate safe image/link URLs (blocks javascript: and data: schemes).
 */
export function isSafeUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Strip dangerous Mongo/NoSQL operator keys and prototype pollution keys recursively.
 */
export function sanitizePayload<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => sanitizePayload(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (key.startsWith('$') || key === '__proto__' || key === 'constructor' || key === 'prototype') {
        continue;
      }
      clean[key] = sanitizePayload(val);
    }
    return clean as T;
  }
  return input;
}
