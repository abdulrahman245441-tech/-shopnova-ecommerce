import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_STORE_CONFIG } from '../data/seedCatalog.ts';
import type {
  AppRoute,
  CartItem,
  Category,
  CustomerUser,
  Order,
  Product,
  Review,
  StoreConfig,
} from '../types/store.ts';

interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppliedCoupon {
  code: string;
  discountAmount: number;
  shippingFee: number;
  message: string;
}

interface StoreContextValue {
  route: AppRoute;
  navigate: (next: AppRoute) => void;
  config: StoreConfig;
  categories: Category[];
  products: Product[];
  reviews: Review[];
  loadingStore: boolean;
  storeError: string | null;
  refreshStorefront: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  shippingFee: number;
  discountAmount: number;
  cartTotal: number;
  appliedCoupon: AppliedCoupon | null;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => void;
  addToCart: (product: Product, qty?: number, size?: string, color?: string, openDrawer?: boolean) => void;
  updateCartQty: (key: string, qty: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;

  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<void>;
  isWishlisted: (productId: string) => boolean;

  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;

  customer: CustomerUser | null;
  customerToken: string | null;
  customerOrders: Order[];
  loginCustomer: (email: string, password: string) => Promise<boolean>;
  registerCustomer: (data: { fullName: string; email: string; password: string; phone?: string }) => Promise<boolean>;
  logoutCustomer: () => void;
  refreshCustomerOrders: () => Promise<void>;
  setCustomer: React.Dispatch<React.SetStateAction<CustomerUser | null>>;

  adminToken: string | null;
  setAdminToken: (token: string | null) => void;

  toasts: ToastMessage[];
  notify: (type: ToastMessage['type'], text: string) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'shopnova_cart_v1';
const WISHLIST_STORAGE_KEY = 'shopnova_wishlist_v1';

export function getDiscountedPrice(product: Product): number {
  const pct = Math.max(0, Math.min(90, product.discountPercent || 0));
  return Math.round(product.price * (1 - pct / 100) * 100) / 100;
}

function parseRouteFromHash(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '');
  if (!raw) return { page: 'home' };
  const [pathPart, queryPart] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart || '');

  const head = segments[0];
  if (head === 'catalog') {
    const filter = params.get('filter') as 'trending' | 'bestsellers' | 'new' | 'offers' | null;
    return {
      page: 'catalog',
      category: params.get('category') || undefined,
      query: params.get('q') || undefined,
      filter: filter || undefined,
    };
  }
  if (head === 'product' && segments[1]) {
    return { page: 'product', slug: decodeURIComponent(segments[1]) };
  }
  if (head === 'cart') return { page: 'cart' };
  if (head === 'checkout') return { page: 'checkout' };
  if (head === 'account') {
    const tab = (params.get('tab') as 'profile' | 'orders' | 'addresses' | 'wishlist') || 'profile';
    return { page: 'account', tab };
  }
  if (head === 'admin') {
    const tab =
      (params.get('tab') as 'overview' | 'products' | 'orders' | 'customers' | 'categories') || 'overview';
    return { page: 'admin', tab };
  }
  if (head === 'about') return { page: 'about' };
  if (head === 'contact') return { page: 'contact' };
  if (head === 'privacy') return { page: 'privacy' };
  if (head === 'terms') return { page: 'terms' };
  if (head === 'returns') return { page: 'returns' };
  return { page: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'catalog': {
      const p = new URLSearchParams();
      if (route.category) p.set('category', route.category);
      if (route.query) p.set('q', route.query);
      if (route.filter) p.set('filter', route.filter);
      const qs = p.toString();
      return qs ? `#/catalog?${qs}` : '#/catalog';
    }
    case 'product':
      return `#/product/${encodeURIComponent(route.slug)}`;
    case 'cart':
      return '#/cart';
    case 'checkout':
      return '#/checkout';
    case 'account':
      return route.tab ? `#/account?tab=${route.tab}` : '#/account';
    case 'admin':
      return route.tab ? `#/admin?tab=${route.tab}` : '#/admin';
    default:
      return `#/${route.page}`;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() => parseRouteFromHash());
  const [config, setConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingStore, setLoadingStore] = useState<boolean>(true);
  const [storeError, setStoreError] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  // Auth tokens kept strictly in React state memory (never localStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const hash = routeToHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onHashChange = () => setRoute(parseRouteFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const refreshStorefront = useCallback(async () => {
    setLoadingStore(true);
    setStoreError(null);
    try {
      const res = await fetch('/api/storefront');
      if (!res.ok) throw new Error('Unable to load ShopNova catalog.');
      const data = (await res.json()) as {
        config: StoreConfig;
        categories: Category[];
        products: Product[];
        reviews: Review[];
      };
      setConfig(data.config);
      setCategories(data.categories);
      setProducts(data.products);
      setReviews(data.reviews);
    } catch (err) {
      setStoreError(err instanceof Error ? err.message : 'Unable to reach storefront server.');
    } finally {
      setLoadingStore(false);
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  // Dynamic SEO Title per page
  useEffect(() => {
    const brand = config.brandName || 'ShopNova';
    let title = `${brand} — Curated Clothing, Cosmetics, Accessories & Electronics`;
    if (route.page === 'catalog') {
      const cat = categories.find((c) => c.slug === route.category);
      title = cat ? `${cat.name} | ${brand}` : `Shop All Products | ${brand}`;
    } else if (route.page === 'product') {
      const p = products.find((item) => item.slug === route.slug);
      title = p ? `${p.name} | ${brand}` : `Product Details | ${brand}`;
    } else if (route.page === 'cart') {
      title = `Shopping Bag | ${brand}`;
    } else if (route.page === 'checkout') {
      title = `Checkout | ${brand}`;
    } else if (route.page === 'account') {
      title = `My Account | ${brand}`;
    } else if (route.page === 'admin') {
      title = `Admin Console | ${brand}`;
    } else if (route.page === 'about') {
      title = `About Us | ${brand}`;
    } else if (route.page === 'contact') {
      title = `Contact Us | ${brand}`;
    } else if (route.page === 'privacy') {
      title = `Privacy Policy | ${brand}`;
    } else if (route.page === 'terms') {
      title = `Terms & Conditions | ${brand}`;
    } else if (route.page === 'returns') {
      title = `Return & Refund Policy | ${brand}`;
    }
    document.title = title;
  }, [route, config.brandName, categories, products]);

  // Persist cart & guest wishlist
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(guestWishlist));
    } catch {
      // Ignore storage quota issues
    }
  }, [guestWishlist]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100) / 100,
    [cart]
  );

  const baseShippingFee = useMemo(() => {
    if (cart.length === 0) return 0;
    return cartSubtotal >= config.freeShippingThreshold ? 0 : config.flatShippingFee;
  }, [cart.length, cartSubtotal, config.freeShippingThreshold, config.flatShippingFee]);

  // Revalidate coupon automatically when cart subtotal changes
  useEffect(() => {
    if (!appliedCoupon || cart.length === 0) {
      if (cart.length === 0 && appliedCoupon) setAppliedCoupon(null);
      return;
    }
    let cancelled = false;
    fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: appliedCoupon.code, subtotal: cartSubtotal }),
    })
      .then(async (r) => {
        if (cancelled) return;
        if (!r.ok) {
          setAppliedCoupon(null);
          return;
        }
        const data = (await r.json()) as AppliedCoupon;
        setAppliedCoupon(data);
      })
      .catch(() => {
        // Keep current state offline
      });
    return () => {
      cancelled = true;
    };
  }, [cartSubtotal, cart.length]);

  const shippingFee = appliedCoupon ? appliedCoupon.shippingFee : baseShippingFee;
  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const cartTotal = useMemo(
    () => Math.max(0, Math.round((cartSubtotal - discountAmount + shippingFee) * 100) / 100),
    [cartSubtotal, discountAmount, shippingFee]
  );

  const applyCoupon = useCallback(
    async (code: string) => {
      try {
        const res = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, subtotal: cartSubtotal }),
        });
        const data = (await res.json()) as AppliedCoupon & { error?: string };
        if (!res.ok) {
          notify('error', data.error || 'Could not apply coupon.');
          return false;
        }
        setAppliedCoupon(data);
        notify('success', data.message);
        return true;
      } catch {
        notify('error', 'Failed to validate coupon.');
        return false;
      }
    },
    [cartSubtotal, notify]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
    notify('info', 'Coupon removed.');
  }, [notify]);

  const addToCart = useCallback(
    (product: Product, qty = 1, size?: string, color?: string, openDrawer = true) => {
      if (product.stock <= 0) {
        notify('error', `${product.name} is currently out of stock.`);
        return;
      }
      const chosenSize = size || product.sizes[0] || undefined;
      const chosenColor = color || product.colors[0]?.name || undefined;
      const key = `${product.id}::${chosenSize || ''}::${chosenColor || ''}`;
      const unitPrice = getDiscountedPrice(product);

      setCart((prev) => {
        const existing = prev.find((item) => item.key === key);
        if (existing) {
          const nextQty = Math.min(product.stock, existing.quantity + qty);
          return prev.map((item) =>
            item.key === key ? { ...item, quantity: nextQty, maxStock: product.stock } : item
          );
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            unitPrice,
            originalPrice: product.price,
            discountPercent: product.discountPercent,
            quantity: Math.min(product.stock, Math.max(1, qty)),
            selectedSize: chosenSize,
            selectedColor: chosenColor,
            imageUrl: product.images[0] || '',
            visualType: product.visualType,
            maxStock: product.stock,
          },
        ];
      });
      notify('success', `Added ${product.name} to your bag.`);
      if (openDrawer) setIsCartOpen(true);
    },
    [notify]
  );

  const updateCartQty = useCallback((key: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(item.maxStock || 50, Math.max(1, qty)) } : item
      )
    );
  }, []);

  const removeFromCart = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const wishlistIds = customer ? customer.wishlistIds : guestWishlist;

  const isWishlisted = useCallback((productId: string) => wishlistIds.includes(productId), [wishlistIds]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      const next = exists ? wishlistIds.filter((id) => id !== productId) : [...wishlistIds, productId];
      if (customer && customerToken) {
        setCustomer({ ...customer, wishlistIds: next });
        try {
          await fetch('/api/account/wishlist', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customerToken}`,
            },
            body: JSON.stringify({ wishlistIds: next }),
          });
        } catch {
          // Non-fatal
        }
      } else {
        setGuestWishlist(next);
      }
      notify('info', exists ? 'Removed from wishlist.' : 'Saved to wishlist.');
    },
    [wishlistIds, customer, customerToken, notify]
  );

  const refreshCustomerOrders = useCallback(async () => {
    if (!customerToken) return;
    try {
      const res = await fetch('/api/account/orders', {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { orders: Order[] };
        setCustomerOrders(data.orders);
      }
    } catch {
      // Ignore
    }
  }, [customerToken]);

  const loginCustomer = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as { token?: string; user?: CustomerUser; error?: string };
        if (!res.ok || !data.token || !data.user) {
          notify('error', data.error || 'Sign in failed.');
          return false;
        }
        setCustomerToken(data.token);
        setCustomer(data.user);
        notify('success', `Welcome back, ${data.user.fullName}.`);
        return true;
      } catch {
        notify('error', 'Network error while signing in.');
        return false;
      }
    },
    [notify]
  );

  const registerCustomer = useCallback(
    async (payload: { fullName: string; email: string; password: string; phone?: string }) => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { token?: string; user?: CustomerUser; error?: string };
        if (!res.ok || !data.token || !data.user) {
          notify('error', data.error || 'Registration failed.');
          return false;
        }
        setCustomerToken(data.token);
        setCustomer(data.user);
        notify('success', `Account created for ${data.user.fullName}.`);
        return true;
      } catch {
        notify('error', 'Network error while creating account.');
        return false;
      }
    },
    [notify]
  );

  const logoutCustomer = useCallback(() => {
    setCustomerToken(null);
    setCustomer(null);
    setCustomerOrders([]);
    notify('info', 'Signed out of your account.');
  }, [notify]);

  useEffect(() => {
    if (customerToken) {
      void refreshCustomerOrders();
    }
  }, [customerToken, refreshCustomerOrders]);

  const value: StoreContextValue = {
    route,
    navigate,
    config,
    categories,
    products,
    reviews,
    loadingStore,
    storeError,
    refreshStorefront,
    cart,
    cartCount,
    cartSubtotal,
    shippingFee,
    discountAmount,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    isCartOpen,
    setIsCartOpen,
    wishlistIds,
    toggleWishlist,
    isWishlisted,
    quickViewProduct,
    setQuickViewProduct,
    customer,
    customerToken,
    customerOrders,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
    refreshCustomerOrders,
    setCustomer,
    adminToken,
    setAdminToken,
    toasts,
    notify,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
