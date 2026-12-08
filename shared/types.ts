export type Lang = 'bn' | 'en';

export interface BilingualText {
  bn: string;
  en: string;
}

export interface AdminUser {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  slug: string;
  name: BilingualText;
  description: BilingualText;
  active: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  colorHex: string;
  stock: number;
}

export interface ProductImage {
  url: string;
  thumbUrl: string;
  alt?: string;
}

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: BilingualText;
  description: BilingualText;
  categoryId: string;
  price: number;
  discountPrice: number | null;
  variants: ProductVariant[];
  images: ProductImage[];
  featured: boolean;
  active: boolean;
  soldCount: number;
  createdAt: string;
  updatedAt: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Approved'
  | 'Shipped'
  | 'Delivered'
  | 'Rejected'
  | 'Cancelled';

export type PaymentMethod = 'COD' | 'bKash' | 'Nagad';
export type DeliveryZone = 'inside_dhaka' | 'outside_dhaka';

export interface OrderItem {
  productId: string;
  productSlug: string;
  sku: string;
  name: BilingualText;
  image: string;
  size: string;
  color: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  district: string;
  deliveryZone: DeliveryZone;
  note: string;
  paymentMethod: PaymentMethod;
  transactionId: string;
  senderNumber: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  deliveryCharge: number;
  total: number;
  status: OrderStatus;
  stockDeducted: boolean;
  rejectReason: string;
  adminNote: string;
  lang: Lang;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  orderNumber: string;
  phone: string;
  customerName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface Banner {
  id: string;
  title: BilingualText;
  subtitle: BilingualText;
  ctaText: BilingualText;
  link: string;
  image: string;
  active: boolean;
  sortOrder: number;
}

export interface StoreSettings {
  shopName: BilingualText;
  tagline: BilingualText;
  logoText: BilingualText;
  phone: string;
  email: string;
  address: BilingualText;
  bkashNumber: string;
  nagadNumber: string;
  deliveryInsideDhaka: number;
  deliveryOutsideDhaka: number;
  freeDeliveryThreshold: number;
  whatsappNumber: string;
  messengerUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  defaultLang: Lang;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  size: string;
  color: string;
  quantity: number;
}

export interface HydratedCartItem extends CartItem {
  product: Product;
  unitPrice: number;
  lineTotal: number;
  availableStock: number;
}

export interface CartState {
  items: HydratedCartItem[];
  couponCode: string | null;
  subtotal: number;
  discountAmount: number;
  estimatedTotal: number;
  totalItems: number;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
}

export interface StoreData {
  admins: AdminUser[];
  categories: Category[];
  products: Product[];
  orders: Order[];
  coupons: Coupon[];
  reviews: Review[];
  banners: Banner[];
  settings: StoreSettings;
  activityLogs: ActivityLog[];
  contactMessages: ContactMessage[];
}
