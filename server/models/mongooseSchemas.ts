import mongoose, { Schema } from 'mongoose';

const BilingualSchema = new Schema(
  {
    bn: { type: String, required: true, trim: true },
    en: { type: String, default: '', trim: true },
  },
  { _id: false }
);

export const AdminSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

export const CategorySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: BilingualSchema, required: true },
    description: { type: BilingualSchema, default: () => ({ bn: '', en: '' }) },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ProductSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sku: { type: String, required: true, unique: true, trim: true },
    name: { type: BilingualSchema, required: true },
    description: { type: BilingualSchema, required: true },
    categoryId: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, default: null, min: 0 },
    variants: [
      {
        id: String,
        size: { type: String, required: true },
        color: { type: String, required: true },
        colorHex: { type: String, default: '#141619' },
        stock: { type: Number, required: true, min: 0, default: 0 },
      },
    ],
    images: [{ url: String, thumbUrl: String, alt: String }],
    featured: { type: Boolean, default: false, index: true },
    active: { type: Boolean, default: true, index: true },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    address: { type: String, required: true },
    district: { type: String, required: true },
    deliveryZone: { type: String, enum: ['inside_dhaka', 'outside_dhaka'], required: true },
    note: { type: String, default: '' },
    paymentMethod: { type: String, enum: ['COD', 'bKash', 'Nagad'], required: true },
    transactionId: { type: String, default: '' },
    senderNumber: { type: String, default: '' },
    items: [
      {
        productId: String,
        productSlug: String,
        sku: String,
        name: BilingualSchema,
        image: String,
        size: String,
        color: String,
        unitPrice: Number,
        quantity: Number,
        lineTotal: Number,
      },
    ],
    subtotal: { type: Number, required: true },
    discountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: null },
    deliveryCharge: { type: Number, default: 0 },
    total: { type: Number, required: true },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Shipped', 'Delivered', 'Rejected', 'Cancelled'],
      default: 'Pending',
      index: true,
    },
    stockDeducted: { type: Boolean, default: false },
    rejectReason: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    lang: { type: String, enum: ['bn', 'en'], default: 'bn' },
  },
  { timestamps: true }
);

export const CouponSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['percentage', 'fixed'], required: true },
    value: { type: Number, required: true, min: 0 },
    minOrderAmount: { type: Number, default: 0, min: 0 },
    usageLimit: { type: Number, default: 0, min: 0 },
    usedCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, required: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ReviewSchema = new Schema(
  {
    productId: { type: String, required: true, index: true },
    orderNumber: { type: String, required: true },
    phone: { type: String, required: true },
    customerName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    approved: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const BannerSchema = new Schema(
  {
    title: { type: BilingualSchema, required: true },
    subtitle: { type: BilingualSchema, default: () => ({ bn: '', en: '' }) },
    ctaText: { type: BilingualSchema, default: () => ({ bn: '', en: '' }) },
    link: { type: String, default: '/products' },
    image: { type: String, required: true },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const SettingSchema = new Schema(
  {
    key: { type: String, default: 'store_settings', unique: true },
    value: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const ActivityLogSchema = new Schema(
  {
    actor: { type: String, required: true },
    action: { type: String, required: true },
    entityType: { type: String, required: true },
    entityId: { type: String, required: true },
    details: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Models = {
  Admin: mongoose.models.Admin || mongoose.model('Admin', AdminSchema),
  Category: mongoose.models.Category || mongoose.model('Category', CategorySchema),
  Product: mongoose.models.Product || mongoose.model('Product', ProductSchema),
  Order: mongoose.models.Order || mongoose.model('Order', OrderSchema),
  Coupon: mongoose.models.Coupon || mongoose.model('Coupon', CouponSchema),
  Review: mongoose.models.Review || mongoose.model('Review', ReviewSchema),
  Banner: mongoose.models.Banner || mongoose.model('Banner', BannerSchema),
  Setting: mongoose.models.Setting || mongoose.model('Setting', SettingSchema),
  ActivityLog: mongoose.models.ActivityLog || mongoose.model('ActivityLog', ActivityLogSchema),
};
