export type CategorySlug = 'clothing' | 'cosmetics' | 'accessories' | 'electronics' | string;

export type VisualType =
  | 'coat'
  | 'shirt'
  | 'knit'
  | 'jacket'
  | 'blouse'
  | 'serum'
  | 'cream'
  | 'cleanser'
  | 'balm'
  | 'spf'
  | 'tint'
  | 'watch'
  | 'bag'
  | 'sunglasses'
  | 'scarf'
  | 'belt'
  | 'duffle'
  | 'headphones'
  | 'phone'
  | 'charger'
  | 'keyboard'
  | 'watchband'
  | 'speaker';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Category {
  id: string;
  name: string;
  slug: CategorySlug;
  description: string;
  imageUrl: string;
}

export interface Product {
  id: string;
  categoryId: string;
  categorySlug: CategorySlug;
  categoryName: string;
  name: string;
  slug: string;
  brand: string;
  description: string;
  highlights: string[];
  price: number;
  discountPercent: number;
  stock: number;
  rating: number;
  reviewCount: number;
  images: string[];
  visualType: VisualType;
  sizes: string[];
  colors: ProductColor[];
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId?: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  isDemo?: boolean;
  createdAt: string;
}

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  brand: string;
  unitPrice: number;
  originalPrice: number;
  discountPercent: number;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  imageUrl: string;
  visualType: VisualType;
  maxStock: number;
}

export interface Coupon {
  code: string;
  discountType: 'percent' | 'fixed' | 'free_shipping';
  discountValue: number;
  minOrderAmount: number;
  description: string;
  active: boolean;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  streetAddress: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export interface CustomerUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: 'customer';
  addresses: Address[];
  wishlistIds: string[];
  createdAt: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'bank_transfer' | 'gateway_pending';

export interface OrderItem {
  productId: string;
  productName: string;
  brand: string;
  unitPrice: number;
  quantity: number;
  selectedSize?: string;
  selectedColor?: string;
  imageUrl?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  city: string;
  postalCode: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discountAmount: number;
  couponCode?: string;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'pending' | 'pending_integration' | 'verified';
  status: OrderStatus;
  isDemo?: boolean;
  createdAt: string;
}

export interface StoreConfig {
  brandName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  freeShippingThreshold: number;
  flatShippingFee: number;
  accentHex: string;
  announcementText: string;
  supabaseConfigured: boolean;
  storageMode: 'demo_local_server' | 'supabase';
}

export interface AdminOverview {
  totalSales: number;
  totalOrders: number;
  totalProducts: number;
  totalCustomers: number;
  recentOrders: Order[];
  salesByMonth: Array<{ label: string; revenue: number; orders: number }>;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'catalog'; category?: string; query?: string; filter?: 'trending' | 'bestsellers' | 'new' | 'offers' }
  | { page: 'product'; slug: string }
  | { page: 'cart' }
  | { page: 'checkout' }
  | { page: 'account'; tab?: 'profile' | 'orders' | 'addresses' | 'wishlist' }
  | { page: 'admin'; tab?: 'overview' | 'products' | 'orders' | 'customers' | 'categories' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'returns' };
