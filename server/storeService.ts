import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_STORE_CONFIG,
  SEED_CATEGORIES,
  SEED_COUPONS,
  SEED_DEMO_ORDERS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
} from '../src/data/seedCatalog.ts';
import type {
  Address,
  Category,
  Coupon,
  CustomerUser,
  Order,
  Product,
  Review,
  StoreConfig,
} from '../src/types/store.ts';

export interface StoredCustomer extends CustomerUser {
  passwordHash: string;
}

export interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface StoreDatabase {
  config: StoreConfig;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  coupons: Coupon[];
  customers: StoredCustomer[];
  orders: Order[];
  newsletterEmails: string[];
  contactSubmissions: ContactSubmission[];
  adminCredentialHash: string | null;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function createInitialCustomers(): StoredCustomer[] {
  // Demo customer profiles with unreachable placeholder hash (users register or create their own accounts)
  const demoCustomers: Array<{ id: string; email: string; fullName: string; phone: string; city: string; address: string; postalCode: string }> = [
    {
      id: 'cust-demo-1',
      email: 'claire.demo@shopnova.example',
      fullName: 'Claire Beaumont',
      phone: '+1 415 555 0142',
      city: 'San Francisco',
      address: '742 Evergreen Terrace, Apt 4B',
      postalCode: '94107',
    },
    {
      id: 'cust-demo-2',
      email: 'marcus.demo@shopnova.example',
      fullName: 'Marcus Vance',
      phone: '+1 212 555 0188',
      city: 'New York',
      address: '118 Mercer Street, Floor 3',
      postalCode: '10012',
    },
    {
      id: 'cust-demo-3',
      email: 'sofia.demo@shopnova.example',
      fullName: 'Sofia Alvarez',
      phone: '+1 305 555 0175',
      city: 'Miami',
      address: '450 Brickell Avenue, Suite 904',
      postalCode: '33131',
    },
  ];

  return demoCustomers.map((c) => ({
    id: c.id,
    email: c.email,
    fullName: c.fullName,
    phone: c.phone,
    role: 'customer',
    passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
    addresses: [
      {
        id: `addr-${c.id}`,
        label: 'Home',
        fullName: c.fullName,
        phone: c.phone,
        streetAddress: c.address,
        city: c.city,
        postalCode: c.postalCode,
        isDefault: true,
      },
    ],
    wishlistIds: ['prod-cl-01', 'prod-co-01'],
    createdAt: '2026-10-01T12:00:00.000Z',
  }));
}

function createDefaultDatabase(): StoreDatabase {
  return {
    config: {
      ...DEFAULT_STORE_CONFIG,
      supabaseConfigured: Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY),
      storageMode:
        process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
          ? 'supabase'
          : 'demo_local_server',
    },
    categories: structuredClone(SEED_CATEGORIES),
    products: structuredClone(SEED_PRODUCTS),
    reviews: structuredClone(SEED_REVIEWS),
    coupons: structuredClone(SEED_COUPONS),
    customers: createInitialCustomers(),
    orders: structuredClone(SEED_DEMO_ORDERS),
    newsletterEmails: [],
    contactSubmissions: [],
    adminCredentialHash: null,
  };
}

let cachedDb: StoreDatabase | null = null;

export function getDb(): StoreDatabase {
  if (cachedDb) return cachedDb;
  ensureDirs();
  if (fs.existsSync(STORE_FILE)) {
    try {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreDatabase>;
      const fallback = createDefaultDatabase();
      cachedDb = {
        ...fallback,
        ...parsed,
        config: {
          ...fallback.config,
          ...(parsed.config || {}),
          supabaseConfigured: Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY),
        },
      };
      return cachedDb;
    } catch {
      cachedDb = createDefaultDatabase();
      saveDb();
      return cachedDb;
    }
  }
  cachedDb = createDefaultDatabase();
  saveDb();
  return cachedDb;
}

export function saveDb(): void {
  if (!cachedDb) return;
  ensureDirs();
  const tempPath = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(cachedDb, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_FILE);
}

export function sanitizeCustomer(c: StoredCustomer): CustomerUser {
  const { passwordHash: _ignored, ...safe } = c;
  return safe;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

export function calculateDiscountedPrice(price: number, discountPercent: number): number {
  const pct = Math.max(0, Math.min(90, Number(discountPercent) || 0));
  return Math.round(price * (1 - pct / 100) * 100) / 100;
}

export function applyCouponCalculation(
  subtotal: number,
  baseShipping: number,
  couponCodeRaw: string | undefined,
  coupons: Coupon[]
): { valid: boolean; coupon?: Coupon; discountAmount: number; shippingFee: number; message: string } {
  const code = (couponCodeRaw || '').trim().toUpperCase();
  if (!code) {
    return { valid: true, discountAmount: 0, shippingFee: baseShipping, message: '' };
  }
  const coupon = coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    return { valid: false, discountAmount: 0, shippingFee: baseShipping, message: 'Invalid or inactive coupon code.' };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discountAmount: 0,
      shippingFee: baseShipping,
      message: `Minimum order of $${coupon.minOrderAmount.toFixed(2)} required for ${coupon.code}.`,
    };
  }
  if (coupon.discountType === 'percent') {
    const discountAmount = Math.round(subtotal * (coupon.discountValue / 100) * 100) / 100;
    return {
      valid: true,
      coupon,
      discountAmount,
      shippingFee: baseShipping,
      message: `${coupon.code} applied (${coupon.discountValue}% off).`,
    };
  }
  if (coupon.discountType === 'fixed') {
    const discountAmount = Math.min(subtotal, Math.round(coupon.discountValue * 100) / 100);
    return {
      valid: true,
      coupon,
      discountAmount,
      shippingFee: baseShipping,
      message: `${coupon.code} applied ($${discountAmount.toFixed(2)} off).`,
    };
  }
  return {
    valid: true,
    coupon,
    discountAmount: 0,
    shippingFee: 0,
    message: `${coupon.code} applied (Free standard shipping).`,
  };
}

export function normalizeAddresses(addresses: Address[], makeDefaultId?: string): Address[] {
  if (addresses.length === 0) return [];
  let hasDefault = false;
  const next = addresses.map((addr) => {
    const isDefault = makeDefaultId ? addr.id === makeDefaultId : addr.isDefault;
    if (isDefault) hasDefault = true;
    return { ...addr, isDefault };
  });
  if (!hasDefault && next[0]) {
    next[0] = { ...next[0], isDefault: true };
  }
  return next;
}
