import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrdersCsv,
  calculateDeliveryCharge,
  canTransitionOrderStatus,
  determineStockAdjustment,
  escapeCsvCell,
  evaluateCoupon,
  formatPrice,
  isSafeUrl,
  isValidBdPhone,
  localizeDigits,
  normalizeBdPhone,
  pickLocalized,
  sanitizePayload,
} from './commerce';
import type { Coupon, Order } from './types';

test('localizeDigits & formatPrice render Bengali numerals and ৳ currency', () => {
  assert.equal(localizeDigits('12345', 'bn'), '১২৩৪৫');
  assert.equal(localizeDigits('12345', 'en'), '12345');
  assert.equal(formatPrice(2450, 'bn'), '৳ ২,৪৫০');
  assert.equal(formatPrice(2450, 'en'), '৳ 2,450');
});

test('pickLocalized falls back to Bangla when English is missing', () => {
  assert.equal(pickLocalized({ bn: 'পাঞ্জাবি', en: 'Panjabi' }, 'en'), 'Panjabi');
  assert.equal(pickLocalized({ bn: 'পাঞ্জাবি', en: '' }, 'en'), 'পাঞ্জাবি');
  assert.equal(pickLocalized({ bn: 'পাঞ্জাবি', en: 'Panjabi' }, 'bn'), 'পাঞ্জাবি');
});

test('Bangladesh phone validation accepts valid 013-019 numbers and rejects invalid ones', () => {
  assert.equal(isValidBdPhone('01712345678'), true);
  assert.equal(isValidBdPhone('+8801812345678'), true);
  assert.equal(normalizeBdPhone('+88 01912-345678'), '01912345678');
  assert.equal(isValidBdPhone('01212345678'), false);
  assert.equal(isValidBdPhone('0171234'), false);
  assert.equal(isValidBdPhone('abc'), false);
});

test('evaluateCoupon calculates percentage and fixed discounts and enforces limits', () => {
  const pctCoupon: Coupon = {
    id: 'c1',
    code: 'EID10',
    type: 'percentage',
    value: 10,
    minOrderAmount: 1500,
    usageLimit: 100,
    usedCount: 5,
    expiresAt: '2028-12-31T00:00:00.000Z',
    active: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const ok = evaluateCoupon(pctCoupon, 2500, new Date('2026-12-01T00:00:00.000Z'));
  assert.equal(ok.valid, true);
  assert.equal(ok.discount, 250);

  const belowMin = evaluateCoupon(pctCoupon, 1000, new Date('2026-12-01T00:00:00.000Z'));
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.errorKey, 'couponMinOrder');

  const expired = evaluateCoupon(pctCoupon, 3000, new Date('2029-01-01T00:00:00.000Z'));
  assert.equal(expired.valid, false);
  assert.equal(expired.errorKey, 'invalidCoupon');
});

test('calculateDeliveryCharge applies Dhaka vs Outside Dhaka and free threshold', () => {
  const settings = {
    deliveryInsideDhaka: 70,
    deliveryOutsideDhaka: 130,
    freeDeliveryThreshold: 5000,
  };
  assert.equal(calculateDeliveryCharge('inside_dhaka', 2000, settings), 70);
  assert.equal(calculateDeliveryCharge('outside_dhaka', 2000, settings), 130);
  assert.equal(calculateDeliveryCharge('outside_dhaka', 5000, settings), 0);
});

test('order status transitions and stock deduction/restoration logic', () => {
  assert.equal(canTransitionOrderStatus('Pending', 'Approved'), true);
  assert.equal(canTransitionOrderStatus('Delivered', 'Cancelled'), false);
  assert.equal(determineStockAdjustment(false, 'Approved'), 'deduct');
  assert.equal(determineStockAdjustment(true, 'Shipped'), 'none');
  assert.equal(determineStockAdjustment(true, 'Cancelled'), 'restore');
  assert.equal(determineStockAdjustment(false, 'Rejected'), 'none');
});

test('CSV export neutralizes spreadsheet formula injection', () => {
  assert.equal(escapeCsvCell('=CMD()'), "'=CMD()");
  assert.equal(escapeCsvCell('Dhaka, BD'), '"Dhaka, BD"');
  const csv = buildOrdersCsv([
    {
      id: 'o1',
      orderNumber: 'TG-2026-1001',
      customerName: '+Malicious',
      phone: '01711000111',
      address: 'Banani',
      district: 'Dhaka',
      deliveryZone: 'inside_dhaka',
      note: '',
      paymentMethod: 'COD',
      transactionId: '',
      senderNumber: '',
      items: [],
      subtotal: 2000,
      discountAmount: 0,
      couponCode: null,
      deliveryCharge: 70,
      total: 2070,
      status: 'Pending',
      stockDeducted: false,
      rejectReason: '',
      adminNote: '',
      lang: 'bn',
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
    } as Order,
  ]);
  assert.ok(csv.includes("'+Malicious"));
});

test('security helpers sanitize NoSQL operators and block javascript URLs', () => {
  const sanitized = sanitizePayload({ name: 'test', $gt: 1, nested: { $ne: 'x', ok: true } });
  assert.deepEqual(sanitized, { name: 'test', nested: { ok: true } });
  assert.equal(isSafeUrl('/products'), true);
  assert.equal(isSafeUrl('https://taatghor.example/shop'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeUrl('data:text/html,<script>'), false);
});
