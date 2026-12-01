import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  UPLOAD_DIR,
  applyCouponCalculation,
  calculateDiscountedPrice,
  getDb,
  hashPassword,
  normalizeAddresses,
  sanitizeCustomer,
  saveDb,
  slugify,
  verifyPassword,
} from './server/storeService.ts';
import type {
  Address,
  AdminOverview,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  Product,
  Review,
} from './src/types/store.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface TokenPayload {
  sub: string;
  role: 'customer' | 'admin';
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function signToken(sub: string, role: 'customer' | 'admin'): string {
  const payload: TokenPayload = {
    sub,
    role,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.sub || !parsed.role || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return verifyToken(header.slice(7).trim());
}

function requireCustomer(req: AuthedRequest, res: Response, next: NextFunction): void {
  const auth = extractBearer(req);
  if (!auth || auth.role !== 'customer') {
    res.status(401).json({ error: 'Customer authentication required.' });
    return;
  }
  req.auth = auth;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const auth = extractBearer(req);
  if (!auth || auth.role !== 'admin') {
    res.status(401).json({ error: 'Administrator authorization required.' });
    return;
  }
  req.auth = auth;
  next();
}

function isSafeString(val: unknown, maxLen = 500): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/') || url.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

const VALID_ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const VALID_PAYMENT_METHODS: PaymentMethod[] = ['cod', 'bank_transfer', 'gateway_pending'];

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Serve uploaded product images safely
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9._-]+$/.test(rawName)) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, rawName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.sendFile(resolved);
  });

  // Public Storefront Bootstrap Data
  app.get('/api/storefront', (_req: Request, res: Response) => {
    const db = getDb();
    res.json({
      config: db.config,
      categories: db.categories,
      products: db.products,
      reviews: db.reviews,
    });
  });

  // Public Products Search & Filter
  app.get('/api/products', (req: Request, res: Response) => {
    const db = getDb();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';
    let list = db.products;
    if (category && category !== 'all') {
      list = list.filter((p) => p.categorySlug.toLowerCase() === category);
    }
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q)
      );
    }
    res.json({ products: list });
  });

  // Public Single Product + Reviews
  app.get('/api/products/:slug', (req: Request, res: Response) => {
    const db = getDb();
    const product = db.products.find((p) => p.slug === req.params.slug || p.id === req.params.slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const reviews = db.reviews.filter((r) => r.productId === product.id);
    res.json({ product, reviews });
  });

  // Public Add Review
  app.post('/api/products/:slug/reviews', (req: Request, res: Response) => {
    const db = getDb();
    const product = db.products.find((p) => p.slug === req.params.slug || p.id === req.params.slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const { authorName, rating, title, comment } = req.body as Record<string, unknown>;
    if (!isSafeString(authorName, 80) || !isSafeString(title, 120) || !isSafeString(comment, 1000)) {
      res.status(400).json({ error: 'Author name, title, and comment are required.' });
      return;
    }
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      return;
    }
    const auth = extractBearer(req);
    const review: Review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      productId: product.id,
      userId: auth?.role === 'customer' ? auth.sub : undefined,
      authorName: authorName.trim(),
      rating: numericRating,
      title: title.trim(),
      comment: comment.trim(),
      verifiedPurchase: auth?.role === 'customer',
      isDemo: false,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    const prodReviews = db.reviews.filter((r) => r.productId === product.id);
    const avg = prodReviews.reduce((acc, r) => acc + r.rating, 0) / prodReviews.length;
    product.rating = Math.round(avg * 10) / 10;
    product.reviewCount = prodReviews.length;
    saveDb();
    res.status(201).json({ review, product });
  });

  // Coupon Validation
  app.post('/api/coupons/validate', (req: Request, res: Response) => {
    const db = getDb();
    const { code, subtotal } = req.body as { code?: string; subtotal?: number };
    const safeSubtotal = Math.max(0, Number(subtotal) || 0);
    const baseShipping = safeSubtotal >= db.config.freeShippingThreshold ? 0 : db.config.flatShippingFee;
    const result = applyCouponCalculation(safeSubtotal, baseShipping, code, db.coupons);
    if (!result.valid) {
      res.status(400).json({ error: result.message });
      return;
    }
    res.json({
      code: result.coupon?.code || '',
      discountAmount: result.discountAmount,
      shippingFee: result.shippingFee,
      message: result.message,
    });
  });

  // Place Order (Guest or Authenticated Customer)
  app.post('/api/orders', (req: Request, res: Response) => {
    const db = getDb();
    const {
      customerName,
      customerEmail,
      customerPhone,
      deliveryAddress,
      city,
      postalCode,
      items,
      couponCode,
      paymentMethod,
    } = req.body as Record<string, unknown>;

    if (
      !isSafeString(customerName, 120) ||
      !isSafeString(customerEmail, 160) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim()) ||
      !isSafeString(customerPhone, 40) ||
      !isSafeString(deliveryAddress, 300) ||
      !isSafeString(city, 100) ||
      !isSafeString(postalCode, 30)
    ) {
      res.status(400).json({ error: 'Please complete all required delivery and contact fields validly.' });
      return;
    }

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const method = String(paymentMethod || '') as PaymentMethod;
    if (!VALID_PAYMENT_METHODS.includes(method)) {
      res.status(400).json({ error: 'Please select a valid payment method.' });
      return;
    }

    const orderItems: OrderItem[] = [];
    let subtotal = 0;

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') {
        res.status(400).json({ error: 'Invalid cart item format.' });
        return;
      }
      const itemObj = rawItem as Record<string, unknown>;
      const product = db.products.find((p) => p.id === String(itemObj.productId || ''));
      const quantity = Number(itemObj.quantity);
      if (!product) {
        res.status(400).json({ error: 'One or more products in your cart are no longer available.' });
        return;
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        res.status(400).json({ error: `Invalid quantity for ${product.name}.` });
        return;
      }
      if (product.stock < quantity) {
        res.status(400).json({
          error:
            product.stock === 0
              ? `${product.name} is currently out of stock.`
              : `Only ${product.stock} unit(s) of ${product.name} remain in stock.`,
        });
        return;
      }
      const unitPrice = calculateDiscountedPrice(product.price, product.discountPercent);
      subtotal += unitPrice * quantity;
      orderItems.push({
        productId: product.id,
        productName: product.name,
        brand: product.brand,
        unitPrice,
        quantity,
        selectedSize: typeof itemObj.selectedSize === 'string' ? itemObj.selectedSize.slice(0, 40) : undefined,
        selectedColor: typeof itemObj.selectedColor === 'string' ? itemObj.selectedColor.slice(0, 40) : undefined,
        imageUrl: product.images[0] || undefined,
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;
    const baseShipping = subtotal >= db.config.freeShippingThreshold ? 0 : db.config.flatShippingFee;
    const couponResult = applyCouponCalculation(
      subtotal,
      baseShipping,
      typeof couponCode === 'string' ? couponCode : undefined,
      db.coupons
    );
    if (!couponResult.valid) {
      res.status(400).json({ error: couponResult.message });
      return;
    }

    // Decrement product stock atomically after validation
    for (const line of orderItems) {
      const product = db.products.find((p) => p.id === line.productId);
      if (product) {
        product.stock = Math.max(0, product.stock - line.quantity);
      }
    }

    const total = Math.max(
      0,
      Math.round((subtotal - couponResult.discountAmount + couponResult.shippingFee) * 100) / 100
    );

    const auth = extractBearer(req);
    const orderNumber = `SN-${1045 + db.orders.length}`;
    const order: Order = {
      id: `ord-${crypto.randomUUID().slice(0, 10)}`,
      orderNumber,
      userId: auth?.role === 'customer' ? auth.sub : undefined,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      customerPhone: customerPhone.trim(),
      deliveryAddress: deliveryAddress.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      items: orderItems,
      subtotal,
      shippingFee: couponResult.shippingFee,
      discountAmount: couponResult.discountAmount,
      couponCode: couponResult.coupon?.code,
      total,
      paymentMethod: method,
      paymentStatus: method === 'gateway_pending' ? 'pending_integration' : 'pending',
      status: 'Pending',
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    saveDb();
    res.status(201).json({ order });
  });

  // Newsletter & Contact
  app.post('/api/newsletter', (req: Request, res: Response) => {
    const db = getDb();
    const { email } = req.body as { email?: unknown };
    if (!isSafeString(email, 160) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const clean = email.trim().toLowerCase();
    if (!db.newsletterEmails.includes(clean)) {
      db.newsletterEmails.push(clean);
      saveDb();
    }
    res.json({ message: 'Subscribed to ShopNova updates. Check code NOVA15 for 15% off.' });
  });

  app.post('/api/contact', (req: Request, res: Response) => {
    const db = getDb();
    const { name, email, subject, message } = req.body as Record<string, unknown>;
    if (
      !isSafeString(name, 100) ||
      !isSafeString(email, 160) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !isSafeString(subject, 160) ||
      !isSafeString(message, 2000)
    ) {
      res.status(400).json({ error: 'All contact form fields are required.' });
      return;
    }
    db.contactSubmissions.unshift({
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
      createdAt: new Date().toISOString(),
    });
    saveDb();
    res.status(201).json({ message: 'Your inquiry has been recorded in this demo storefront.' });
  });

  // ================= CUSTOMER AUTH & ACCOUNT =================
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const db = getDb();
    const { fullName, email, password, phone } = req.body as Record<string, unknown>;
    if (
      !isSafeString(fullName, 120) ||
      !isSafeString(email, 160) ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' ||
      password.length < 6 ||
      password.length > 128
    ) {
      res.status(400).json({ error: 'Valid name, email, and password (min 6 chars) are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (db.customers.some((c) => c.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const customer = {
      id: `cust-${crypto.randomUUID().slice(0, 10)}`,
      email: cleanEmail,
      fullName: fullName.trim(),
      phone: typeof phone === 'string' ? phone.trim().slice(0, 40) : '',
      role: 'customer' as const,
      passwordHash: hashPassword(password),
      addresses: [],
      wishlistIds: [],
      createdAt: new Date().toISOString(),
    };
    db.customers.unshift(customer);
    saveDb();
    const token = signToken(customer.id, 'customer');
    res.status(201).json({ token, user: sanitizeCustomer(customer) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const db = getDb();
    const { email, password } = req.body as Record<string, unknown>;
    if (!isSafeString(email, 160) || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    const customer = db.customers.find((c) => c.email.toLowerCase() === cleanEmail);
    if (!customer || !verifyPassword(password, customer.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
    const token = signToken(customer.id, 'customer');
    res.json({ token, user: sanitizeCustomer(customer) });
  });

  app.get('/api/auth/me', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    res.json({ user: sanitizeCustomer(customer) });
  });

  app.put('/api/account/profile', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { fullName, phone } = req.body as Record<string, unknown>;
    if (!isSafeString(fullName, 120)) {
      res.status(400).json({ error: 'Full name is required.' });
      return;
    }
    customer.fullName = fullName.trim();
    if (typeof phone === 'string') {
      customer.phone = phone.trim().slice(0, 40);
    }
    saveDb();
    res.json({ user: sanitizeCustomer(customer) });
  });

  app.post('/api/account/addresses', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { label, fullName, phone, streetAddress, city, postalCode, isDefault } = req.body as Record<
      string,
      unknown
    >;
    if (
      !isSafeString(fullName, 120) ||
      !isSafeString(phone, 40) ||
      !isSafeString(streetAddress, 300) ||
      !isSafeString(city, 100) ||
      !isSafeString(postalCode, 30)
    ) {
      res.status(400).json({ error: 'All address fields are required.' });
      return;
    }
    const newAddr: Address = {
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      label: isSafeString(label, 40) ? label.trim() : 'Home',
      fullName: fullName.trim(),
      phone: phone.trim(),
      streetAddress: streetAddress.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      isDefault: Boolean(isDefault) || customer.addresses.length === 0,
    };
    customer.addresses = normalizeAddresses(
      [...customer.addresses, newAddr],
      newAddr.isDefault ? newAddr.id : undefined
    );
    saveDb();
    res.status(201).json({ user: sanitizeCustomer(customer) });
  });

  app.delete('/api/account/addresses/:id', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    customer.addresses = normalizeAddresses(customer.addresses.filter((a) => a.id !== req.params.id));
    saveDb();
    res.json({ user: sanitizeCustomer(customer) });
  });

  app.patch('/api/account/addresses/:id/default', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    customer.addresses = normalizeAddresses(customer.addresses, String(req.params.id));
    saveDb();
    res.json({ user: sanitizeCustomer(customer) });
  });

  app.put('/api/account/wishlist', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const { wishlistIds } = req.body as { wishlistIds?: unknown };
    if (!Array.isArray(wishlistIds)) {
      res.status(400).json({ error: 'Invalid wishlist format.' });
      return;
    }
    const validProductIds = new Set(db.products.map((p) => p.id));
    customer.wishlistIds = wishlistIds
      .filter((id): id is string => typeof id === 'string' && validProductIds.has(id))
      .slice(0, 100);
    saveDb();
    res.json({ user: sanitizeCustomer(customer) });
  });

  app.get('/api/account/orders', requireCustomer, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (!customer) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    const orders = db.orders.filter(
      (o) => o.userId === customer.id || o.customerEmail.toLowerCase() === customer.email.toLowerCase()
    );
    res.json({ orders });
  });

  // ================= ADMIN AUTH & DASHBOARD =================
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const needsSetup = !envPasscode && !db.adminCredentialHash;
    res.json({
      needsSetup,
      envManaged: Boolean(envPasscode),
    });
  });

  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode || db.adminCredentialHash) {
      res.status(409).json({ error: 'Administrator credentials are already configured.' });
      return;
    }
    const { passcode } = req.body as { passcode?: unknown };
    if (typeof passcode !== 'string' || passcode.trim().length < 6 || passcode.trim().length > 128) {
      res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
      return;
    }
    db.adminCredentialHash = hashPassword(passcode.trim());
    saveDb();
    const token = signToken('admin-root', 'admin');
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const db = getDb();
    const { passcode } = req.body as { passcode?: unknown };
    if (typeof passcode !== 'string' || !passcode) {
      res.status(400).json({ error: 'Administrator passcode is required.' });
      return;
    }
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid administrator passcode.' });
        return;
      }
      res.json({ token: signToken('admin-root', 'admin') });
      return;
    }
    if (!db.adminCredentialHash) {
      res.status(403).json({ error: 'Administrator password has not been claimed yet.' });
      return;
    }
    if (!verifyPassword(passcode, db.adminCredentialHash)) {
      res.status(401).json({ error: 'Invalid administrator passcode.' });
      return;
    }
    res.json({ token: signToken('admin-root', 'admin') });
  });

  app.get('/api/admin/overview', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const db = getDb();
    const activeOrders = db.orders.filter((o) => o.status !== 'Cancelled');
    const totalSales = Math.round(activeOrders.reduce((acc, o) => acc + o.total, 0) * 100) / 100;

    // Group orders by month (plus baseline historical context if needed)
    const monthBuckets = new Map<string, { label: string; revenue: number; orders: number }>();
    const monthNames = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (const m of monthNames) {
      monthBuckets.set(m, { label: m, revenue: 0, orders: 0 });
    }
    for (const order of activeOrders) {
      const d = new Date(order.createdAt);
      const label = d.toLocaleString('en-US', { month: 'short' });
      const existing = monthBuckets.get(label) || { label, revenue: 0, orders: 0 };
      existing.revenue = Math.round((existing.revenue + order.total) * 100) / 100;
      existing.orders += 1;
      monthBuckets.set(label, existing);
    }

    const overview: AdminOverview = {
      totalSales,
      totalOrders: db.orders.length,
      totalProducts: db.products.length,
      totalCustomers: db.customers.length,
      recentOrders: db.orders.slice(0, 6),
      salesByMonth: Array.from(monthBuckets.values()),
    };
    res.json({
      overview,
      orders: db.orders,
      customers: db.customers.map(sanitizeCustomer),
      categories: db.categories,
      products: db.products,
    });
  });

  app.post('/api/admin/upload', requireAdmin, (req: AuthedRequest, res: Response) => {
    const { dataUrl } = req.body as { dataUrl?: unknown };
    if (typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Image payload is required.' });
      return;
    }
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Only PNG, JPEG, or WEBP images are supported.' });
      return;
    }
    const mime = match[1];
    const base64 = match[2];
    const buffer = Buffer.from(base64, 'base64');
    if (buffer.byteLength > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image file must be 4MB or smaller.' });
      return;
    }
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const filename = `prod-${crypto.randomUUID().slice(0, 12)}.${ext}`;
    const resolved = path.resolve(UPLOAD_DIR, filename);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }
    fs.writeFileSync(resolved, buffer);
    res.status(201).json({ imageUrl: `/uploads/${filename}` });
  });

  app.post('/api/admin/products', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const body = req.body as Record<string, unknown>;
    if (!isSafeString(body.name, 140) || !isSafeString(body.brand, 80) || !isSafeString(body.description, 2000)) {
      res.status(400).json({ error: 'Product name, brand, and description are required.' });
      return;
    }
    const category = db.categories.find((c) => c.id === String(body.categoryId || ''));
    if (!category) {
      res.status(400).json({ error: 'Valid category is required.' });
      return;
    }
    const price = Number(body.price);
    const discountPercent = Number(body.discountPercent || 0);
    const stock = Number(body.stock ?? 0);
    if (Number.isNaN(price) || price < 0 || Number.isNaN(stock) || stock < 0) {
      res.status(400).json({ error: 'Valid non-negative price and stock are required.' });
      return;
    }
    const rawImages = Array.isArray(body.images)
      ? body.images.filter((u): u is string => typeof u === 'string' && isSafeImageUrl(u.trim()))
      : [];

    const baseSlug = slugify(body.name);
    const uniqueSlug = db.products.some((p) => p.slug === baseSlug)
      ? `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`
      : baseSlug;

    const product: Product = {
      id: `prod-${crypto.randomUUID().slice(0, 8)}`,
      categoryId: category.id,
      categorySlug: category.slug,
      categoryName: category.name,
      name: body.name.trim(),
      slug: uniqueSlug,
      brand: body.brand.trim(),
      description: body.description.trim(),
      highlights: Array.isArray(body.highlights)
        ? body.highlights.filter((h): h is string => typeof h === 'string' && h.trim().length > 0).slice(0, 6)
        : ['Curated ShopNova edition'],
      price: Math.round(price * 100) / 100,
      discountPercent: Math.max(0, Math.min(90, Math.round(discountPercent))),
      stock: Math.round(stock),
      rating: 5.0,
      reviewCount: 0,
      images: rawImages,
      visualType: (typeof body.visualType === 'string' ? body.visualType : 'coat') as Product['visualType'],
      sizes: Array.isArray(body.sizes)
        ? body.sizes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        : ['One Size'],
      colors: Array.isArray(body.colors) && body.colors.length > 0
        ? (body.colors as Product['colors'])
        : [{ name: 'Obsidian', hex: '#18181B' }],
      isTrending: Boolean(body.isTrending),
      isBestSeller: Boolean(body.isBestSeller),
      isNewArrival: Boolean(body.isNewArrival ?? true),
      isDemo: false,
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(product);
    saveDb();
    res.status(201).json({ product });
  });

  app.put('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    if (isSafeString(body.name, 140)) product.name = body.name.trim();
    if (isSafeString(body.brand, 80)) product.brand = body.brand.trim();
    if (isSafeString(body.description, 2000)) product.description = body.description.trim();
    if (typeof body.categoryId === 'string') {
      const cat = db.categories.find((c) => c.id === body.categoryId);
      if (cat) {
        product.categoryId = cat.id;
        product.categorySlug = cat.slug;
        product.categoryName = cat.name;
      }
    }
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isNaN(p) && p >= 0) product.price = Math.round(p * 100) / 100;
    }
    if (body.discountPercent !== undefined) {
      const d = Number(body.discountPercent);
      if (!Number.isNaN(d)) product.discountPercent = Math.max(0, Math.min(90, Math.round(d)));
    }
    if (body.stock !== undefined) {
      const s = Number(body.stock);
      if (!Number.isNaN(s) && s >= 0) product.stock = Math.round(s);
    }
    if (Array.isArray(body.images)) {
      product.images = body.images.filter((u): u is string => typeof u === 'string' && isSafeImageUrl(u.trim()));
    }
    if (Array.isArray(body.sizes)) {
      product.sizes = body.sizes.filter((s): s is string => typeof s === 'string' && s.trim().length > 0);
    }
    if (typeof body.isTrending === 'boolean') product.isTrending = body.isTrending;
    if (typeof body.isBestSeller === 'boolean') product.isBestSeller = body.isBestSeller;
    if (typeof body.isNewArrival === 'boolean') product.isNewArrival = body.isNewArrival;
    saveDb();
    res.json({ product });
  });

  app.delete('/api/admin/products/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const prevLen = db.products.length;
    db.products = db.products.filter((p) => p.id !== req.params.id);
    if (db.products.length === prevLen) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    saveDb();
    res.json({ deleted: true });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const { status } = req.body as { status?: OrderStatus };
    if (!status || !VALID_ORDER_STATUSES.includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    order.status = status;
    if (status === 'Delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'verified';
    }
    saveDb();
    res.json({ order });
  });

  app.post('/api/admin/categories', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const { name, description, imageUrl } = req.body as Record<string, unknown>;
    if (!isSafeString(name, 80)) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = slugify(name);
    if (db.categories.some((c) => c.slug === slug)) {
      res.status(409).json({ error: 'A category with this name already exists.' });
      return;
    }
    const category = {
      id: `cat-${crypto.randomUUID().slice(0, 8)}`,
      name: name.trim(),
      slug,
      description: isSafeString(description, 300) ? description.trim() : `${name.trim()} collection`,
      imageUrl: typeof imageUrl === 'string' && isSafeImageUrl(imageUrl.trim()) ? imageUrl.trim() : '',
    };
    db.categories.push(category);
    saveDb();
    res.status(201).json({ category });
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const category = db.categories.find((c) => c.id === req.params.id);
    if (!category) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const { name, description, imageUrl } = req.body as Record<string, unknown>;
    if (isSafeString(name, 80)) {
      category.name = name.trim();
      for (const p of db.products) {
        if (p.categoryId === category.id) p.categoryName = category.name;
      }
    }
    if (typeof description === 'string') category.description = description.trim().slice(0, 300);
    if (typeof imageUrl === 'string' && (imageUrl.trim() === '' || isSafeImageUrl(imageUrl.trim()))) {
      category.imageUrl = imageUrl.trim();
    }
    saveDb();
    res.json({ category });
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = getDb();
    const hasProducts = db.products.some((p) => p.categoryId === req.params.id);
    if (hasProducts) {
      res.status(400).json({ error: 'Reassign or delete products in this category before removing it.' });
      return;
    }
    const prevLen = db.categories.length;
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    if (db.categories.length === prevLen) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    saveDb();
    res.json({ deleted: true });
  });

  // Frontend Vite / Static Middleware
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShopNova server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ShopNova server:', err);
  process.exit(1);
});
