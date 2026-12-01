import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  DollarSign,
  Edit3,
  FolderTree,
  Lock,
  LogOut,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { getDiscountedPrice, useStore } from '../context/StoreContext.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import type {
  AdminOverview,
  Category,
  CustomerUser,
  Order,
  OrderStatus,
  Product,
  VisualType,
} from '../types/store.ts';

const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

const VISUAL_TYPES: VisualType[] = [
  'coat',
  'shirt',
  'knit',
  'jacket',
  'blouse',
  'serum',
  'cream',
  'cleanser',
  'balm',
  'spf',
  'tint',
  'watch',
  'bag',
  'sunglasses',
  'scarf',
  'belt',
  'duffle',
  'headphones',
  'phone',
  'charger',
  'keyboard',
  'watchband',
  'speaker',
];

function statusStyle(status: OrderStatus): string {
  switch (status) {
    case 'Delivered':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'Shipped':
    case 'Confirmed':
      return 'text-[#5B21B6] bg-[#F5F3FF] border-[#DDD6FE]';
    case 'Processing':
    case 'Pending':
      return 'text-amber-700 bg-amber-50 border-amber-200';
    case 'Cancelled':
      return 'text-red-700 bg-red-50 border-red-200';
  }
}

export function AdminDashboardPage() {
  const { route, navigate, adminToken, setAdminToken, refreshStorefront, notify } = useStore();
  const activeTab = (route.page === 'admin' && route.tab) || 'overview';

  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<CustomerUser[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  // Search & filter states
  const [productQuery, setProductQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [inspectedOrder, setInspectedOrder] = useState<Order | null>(null);
  const [inspectedCustomer, setInspectedCustomer] = useState<CustomerUser | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pBrand, setPBrand] = useState('');
  const [pCategoryId, setPCategoryId] = useState('');
  const [pDescription, setPDescription] = useState('');
  const [pPrice, setPPrice] = useState('99');
  const [pDiscount, setPDiscount] = useState('0');
  const [pStock, setPStock] = useState('20');
  const [pSizes, setPSizes] = useState('S, M, L');
  const [pImageUrl, setPImageUrl] = useState('');
  const [pVisualType, setPVisualType] = useState<VisualType>('coat');
  const [pTrending, setPTrending] = useState(false);
  const [pBestSeller, setPBestSeller] = useState(false);
  const [pNewArrival, setPNewArrival] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category modal state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editingCat, setEditingCat] = useState<Category | null>(null);

  const checkAdminStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as { needsSetup: boolean };
      setNeedsSetup(data.needsSetup);
    } catch {
      setNeedsSetup(false);
    }
  }, []);

  useEffect(() => {
    void checkAdminStatus();
  }, [checkAdminStatus]);

  const fetchAdminOverview = useCallback(async () => {
    if (!adminToken) return;
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const data = (await res.json()) as {
        overview: AdminOverview;
        orders: Order[];
        customers: CustomerUser[];
        categories: Category[];
        products: Product[];
      };
      setOverview(data.overview);
      setOrders(data.orders);
      setCustomers(data.customers);
      setCategories(data.categories);
      setProducts(data.products);
    } catch {
      notify('error', 'Failed to load admin console data.');
    } finally {
      setLoadingData(false);
    }
  }, [adminToken, setAdminToken, notify]);

  useEffect(() => {
    if (adminToken) {
      void fetchAdminOverview();
    }
  }, [adminToken, fetchAdminOverview]);

  const handleAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.length < 6) {
      notify('error', 'Administrator passcode must be at least 6 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscode) {
      notify('error', 'Passcodes do not match.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        notify('error', data.error || 'Could not claim administrator access.');
      } else {
        setAdminToken(data.token);
        setNeedsSetup(false);
        setPasscodeInput('');
        setConfirmPasscode('');
        notify('success', 'Administrator password set and session active.');
      }
    } catch {
      notify('error', 'Network error.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        notify('error', data.error || 'Invalid administrator passcode.');
      } else {
        setAdminToken(data.token);
        setPasscodeInput('');
        notify('success', 'Administrator session unlocked.');
      }
    } catch {
      notify('error', 'Network error.');
    } finally {
      setAuthBusy(false);
    }
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPBrand('');
    setPCategoryId(categories[0]?.id || '');
    setPDescription('');
    setPPrice('99');
    setPDiscount('0');
    setPStock('25');
    setPSizes('S, M, L');
    setPImageUrl('');
    setPVisualType('coat');
    setPTrending(false);
    setPBestSeller(false);
    setPNewArrival(true);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPBrand(p.brand);
    setPCategoryId(p.categoryId);
    setPDescription(p.description);
    setPPrice(String(p.price));
    setPDiscount(String(p.discountPercent));
    setPStock(String(p.stock));
    setPSizes(p.sizes.join(', '));
    setPImageUrl(p.images[0] || '');
    setPVisualType(p.visualType);
    setPTrending(p.isTrending);
    setPBestSeller(p.isBestSeller);
    setPNewArrival(p.isNewArrival);
    setProductModalOpen(true);
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !adminToken) return;
    if (file.size > 4 * 1024 * 1024) {
      notify('error', 'Image must be 4MB or smaller.');
      return;
    }
    setUploadingImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Read error'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = (await res.json()) as { imageUrl?: string; error?: string };
      if (!res.ok || !data.imageUrl) {
        notify('error', data.error || 'Image upload failed.');
      } else {
        setPImageUrl(data.imageUrl);
        notify('success', 'Product image uploaded.');
      }
    } catch {
      notify('error', 'Failed to upload image.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingProduct(true);
    const payload = {
      name: pName,
      brand: pBrand,
      categoryId: pCategoryId,
      description: pDescription,
      price: Number(pPrice),
      discountPercent: Number(pDiscount),
      stock: Number(pStock),
      sizes: pSizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      images: pImageUrl.trim() ? [pImageUrl.trim()] : [],
      visualType: pVisualType,
      isTrending: pTrending,
      isBestSeller: pBestSeller,
      isNewArrival: pNewArrival,
    };

    try {
      const url = editingProduct
        ? `/api/admin/products/${encodeURIComponent(editingProduct.id)}`
        : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify('error', data.error || 'Could not save product.');
      } else {
        setProductModalOpen(false);
        notify('success', editingProduct ? 'Product updated.' : 'Product created.');
        await Promise.all([fetchAdminOverview(), refreshStorefront()]);
      }
    } catch {
      notify('error', 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        notify('info', 'Product deleted.');
        await Promise.all([fetchAdminOverview(), refreshStorefront()]);
      }
    } catch {
      notify('error', 'Could not delete product.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        notify('error', data.error || 'Could not update order status.');
      } else {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order! : o)));
        if (inspectedOrder?.id === orderId) setInspectedOrder(data.order);
        notify('success', `Order ${data.order.orderNumber} marked as ${status}.`);
      }
    } catch {
      notify('error', 'Failed to update status.');
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    try {
      const url = editingCat
        ? `/api/admin/categories/${encodeURIComponent(editingCat.id)}`
        : '/api/admin/categories';
      const method = editingCat ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name: catName, description: catDesc }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify('error', data.error || 'Category operation failed.');
      } else {
        setCatName('');
        setCatDesc('');
        setEditingCat(null);
        notify('success', editingCat ? 'Category updated.' : 'Category added.');
        await Promise.all([fetchAdminOverview(), refreshStorefront()]);
      }
    } catch {
      notify('error', 'Failed to save category.');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/admin/categories/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        notify('error', data.error || 'Could not delete category.');
      } else {
        notify('info', 'Category deleted.');
        await Promise.all([fetchAdminOverview(), refreshStorefront()]);
      }
    } catch {
      notify('error', 'Failed to delete category.');
    }
  };

  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q)
    );
  }, [products, productQuery]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  // Admin Login / First-Run Setup Gate
  if (!adminToken) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-[#E5E5EC] bg-white p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#0F0F14]">
                {needsSetup ? 'Set Administrator Password' : 'Admin Console Sign-In'}
              </h1>
              <p className="text-xs text-[#525260]">
                {needsSetup
                  ? 'First-run setup: create an admin passcode stored hashed on the server.'
                  : 'Authorized store managers only.'}
              </p>
            </div>
          </div>

          {needsSetup === null ? (
            <div className="py-6 text-center text-sm text-[#525260]">Checking console status...</div>
          ) : needsSetup ? (
            <form onSubmit={handleAdminSetup} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">
                  New Administrator Passcode
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">
                  Confirm Passcode
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold cursor-pointer"
              >
                {authBusy ? 'Configuring...' : 'Save & Open Admin Console'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">
                  Administrator Passcode
                </label>
                <input
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full h-11 rounded-lg bg-[#0F0F14] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {authBusy ? 'Verifying...' : 'Unlock Admin Dashboard'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="w-full text-center text-xs text-[#525260] hover:text-[#0F0F14] cursor-pointer"
          >
            Return to Storefront
          </button>
        </div>
      </div>
    );
  }

  const maxRevenue = Math.max(100, ...(overview?.salesByMonth.map((m) => m.revenue) || [100]));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5EC]">
        <div>
          <p className="text-xs font-medium text-[#6D28D9]">ShopNova Management · Demo Storefront</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F0F14]">
            Admin Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="h-10 px-4 rounded-lg border border-[#E5E5EC] text-xs font-medium text-[#0F0F14] inline-flex items-center gap-1.5 hover:border-[#6D28D9] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAdminToken(null);
              notify('info', 'Admin session locked.');
            }}
            className="h-10 px-4 rounded-lg bg-[#0F0F14] hover:bg-red-700 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Lock Console</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-1">
          {(
            [
              { id: 'overview', label: 'Overview', icon: BarChart3 },
              { id: 'products', label: `Products (${products.length})`, icon: Package },
              { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
              { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
              { id: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate({ page: 'admin', tab: item.id })}
                className={`w-full px-4 py-2.5 rounded-lg text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#F5F3FF] text-[#6D28D9]'
                    : 'text-[#525260] hover:bg-[#F8F8FB] hover:text-[#0F0F14]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {loadingData && !overview ? (
            <div className="rounded-xl border border-[#E5E5EC] p-10 text-center text-sm text-[#525260]">
              Loading dashboard metrics...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {[
                      {
                        label: 'Total Sales',
                        value: `$${overview.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                        icon: DollarSign,
                      },
                      { label: 'Total Orders', value: String(overview.totalOrders), icon: ShoppingCart },
                      { label: 'Total Products', value: String(overview.totalProducts), icon: Package },
                      { label: 'Total Customers', value: String(overview.totalCustomers), icon: Users },
                    ].map((kpi) => {
                      const Icon = kpi.icon;
                      return (
                        <div key={kpi.label} className="rounded-xl border border-[#E5E5EC] bg-white p-5 space-y-2">
                          <div className="flex items-center justify-between text-xs text-[#525260]">
                            <span>{kpi.label}</span>
                            <Icon className="h-4 w-4 text-[#6D28D9]" />
                          </div>
                          <p className="font-display text-2xl font-bold tabular-nums text-[#0F0F14]">
                            {kpi.value}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Sales Overview Chart */}
                  <div className="rounded-xl border border-[#E5E5EC] bg-white p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="font-display text-lg font-semibold text-[#0F0F14]">
                          Sales Overview
                        </h2>
                        <p className="text-xs text-[#525260]">Monthly gross order revenue (USD)</p>
                      </div>
                      <span className="text-xs font-mono text-[#6D28D9]">Active Orders</span>
                    </div>

                    <div className="grid grid-cols-6 gap-3 items-end h-44 pt-6 border-b border-[#E5E5EC]">
                      {overview.salesByMonth.map((bar) => {
                        const pct = Math.max(4, Math.round((bar.revenue / maxRevenue) * 100));
                        return (
                          <div key={bar.label} className="flex flex-col items-center justify-end h-full gap-2">
                            <span className="text-[11px] font-mono tabular-nums text-[#525260]">
                              ${Math.round(bar.revenue)}
                            </span>
                            <div
                              className="w-full max-w-[44px] rounded-t-md bg-[#6D28D9] transition-all"
                              style={{ height: `${pct}%` }}
                              title={`${bar.label}: $${bar.revenue.toFixed(2)} (${bar.orders} orders)`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-6 gap-3 text-center text-xs font-medium text-[#525260]">
                      {overview.salesByMonth.map((bar) => (
                        <span key={bar.label}>{bar.label}</span>
                      ))}
                    </div>
                  </div>

                  {/* Recent Orders Table */}
                  <div className="rounded-xl border border-[#E5E5EC] bg-white overflow-hidden">
                    <div className="px-6 py-4 border-b border-[#E5E5EC] flex items-center justify-between">
                      <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Recent Orders</h2>
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'admin', tab: 'orders' })}
                        className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
                      >
                        Manage all orders
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-[#FAFAFC] text-xs text-[#525260] border-b border-[#E5E5EC]">
                          <tr>
                            <th className="px-5 py-3 font-medium">Order</th>
                            <th className="px-5 py-3 font-medium">Customer</th>
                            <th className="px-5 py-3 font-medium">Status</th>
                            <th className="px-5 py-3 font-medium text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F5]">
                          {overview.recentOrders.map((o) => (
                            <tr key={o.id} className="hover:bg-[#FAFAFC]">
                              <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0F0F14]">
                                {o.orderNumber}
                              </td>
                              <td className="px-5 py-3 text-xs text-[#0F0F14]">{o.customerName}</td>
                              <td className="px-5 py-3">
                                <span className={`px-2 py-0.5 rounded border text-[11px] font-medium ${statusStyle(o.status)}`}>
                                  {o.status}
                                </span>
                              </td>
                              <td className="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                                ${o.total.toFixed(2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* PRODUCTS TAB */}
              {activeTab === 'products' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="h-4 w-4 text-[#717182] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="Search inventory..."
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={openAddProduct}
                      className="h-10 px-4 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Product</span>
                    </button>
                  </div>

                  <div className="rounded-xl border border-[#E5E5EC] bg-white overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#FAFAFC] text-xs text-[#525260] border-b border-[#E5E5EC]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Product</th>
                          <th className="px-4 py-3 font-medium">Category</th>
                          <th className="px-4 py-3 font-medium text-right">Price</th>
                          <th className="px-4 py-3 font-medium text-right">Discount</th>
                          <th className="px-4 py-3 font-medium text-right">Stock</th>
                          <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0F5]">
                        {filteredProducts.map((p) => (
                          <tr key={p.id} className="hover:bg-[#FAFAFC]">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <ProductVisual
                                  imageUrl={p.images[0]}
                                  visualType={p.visualType}
                                  alt={p.name}
                                  className="h-10 w-10 rounded-md shrink-0 border border-[#E5E5EC]"
                                />
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#0F0F14] truncate max-w-[210px]">
                                    {p.name}
                                  </p>
                                  <p className="text-[11px] text-[#525260]">{p.brand}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#525260]">{p.categoryName}</td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                              ${getDiscountedPrice(p).toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#6D28D9]">
                              {p.discountPercent}%
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                              <span className={p.stock === 0 ? 'text-red-600 font-semibold' : ''}>{p.stock}</span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openEditProduct(p)}
                                  aria-label={`Edit ${p.name}`}
                                  className="p-1.5 text-[#525260] hover:text-[#6D28D9] cursor-pointer"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteProduct(p.id)}
                                  aria-label={`Delete ${p.name}`}
                                  className="p-1.5 text-[#525260] hover:text-red-600 cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ORDERS TAB */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {(['All', ...ORDER_STATUSES] as const).map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setOrderStatusFilter(status)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          orderStatusFilter === status
                            ? 'bg-[#0F0F14] border-[#0F0F14] text-white'
                            : 'bg-white border-[#E5E5EC] text-[#525260] hover:text-[#0F0F14]'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl border border-[#E5E5EC] bg-white overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#FAFAFC] text-xs text-[#525260] border-b border-[#E5E5EC]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Order</th>
                          <th className="px-4 py-3 font-medium">Customer</th>
                          <th className="px-4 py-3 font-medium">Payment</th>
                          <th className="px-4 py-3 font-medium">Status</th>
                          <th className="px-4 py-3 font-medium text-right">Total</th>
                          <th className="px-4 py-3 font-medium text-right">Inspect</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0F5]">
                        {filteredOrders.map((order) => (
                          <tr key={order.id} className="hover:bg-[#FAFAFC]">
                            <td className="px-4 py-3">
                              <p className="font-mono text-xs font-semibold text-[#0F0F14]">
                                {order.orderNumber}
                              </p>
                              <p className="text-[11px] text-[#717182]">
                                {new Date(order.createdAt).toLocaleDateString()}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="text-xs font-medium text-[#0F0F14]">{order.customerName}</p>
                              <p className="text-[11px] text-[#525260]">{order.customerEmail}</p>
                            </td>
                            <td className="px-4 py-3 text-xs text-[#525260] uppercase">
                              {order.paymentMethod.replace('_', ' ')}
                            </td>
                            <td className="px-4 py-3">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  void handleUpdateOrderStatus(order.id, e.target.value as OrderStatus)
                                }
                                aria-label={`Update status for ${order.orderNumber}`}
                                className="h-8 px-2 rounded-md border border-[#E5E5EC] bg-white text-xs font-medium cursor-pointer"
                              >
                                {ORDER_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    {s}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                              ${order.total.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setInspectedOrder(order)}
                                className="px-3 py-1 rounded-md border border-[#E5E5EC] text-xs font-medium hover:border-[#6D28D9] cursor-pointer"
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* CUSTOMERS TAB */}
              {activeTab === 'customers' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-[#E5E5EC] bg-white overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#FAFAFC] text-xs text-[#525260] border-b border-[#E5E5EC]">
                        <tr>
                          <th className="px-4 py-3 font-medium">Customer</th>
                          <th className="px-4 py-3 font-medium">Phone</th>
                          <th className="px-4 py-3 font-medium text-right">Orders</th>
                          <th className="px-4 py-3 font-medium text-right">Total Spend</th>
                          <th className="px-4 py-3 font-medium text-right">History</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0F0F5]">
                        {customers.map((c) => {
                          const custOrders = orders.filter(
                            (o) =>
                              o.userId === c.id ||
                              o.customerEmail.toLowerCase() === c.email.toLowerCase()
                          );
                          const spend = custOrders.reduce((s, o) => s + o.total, 0);
                          return (
                            <tr key={c.id} className="hover:bg-[#FAFAFC]">
                              <td className="px-4 py-3">
                                <p className="text-xs font-semibold text-[#0F0F14]">{c.fullName}</p>
                                <p className="text-[11px] text-[#525260]">{c.email}</p>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#525260]">{c.phone || '—'}</td>
                              <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                                {custOrders.length}
                              </td>
                              <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums">
                                ${spend.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => setInspectedCustomer(c)}
                                  className="px-3 py-1 rounded-md border border-[#E5E5EC] text-xs font-medium hover:border-[#6D28D9] cursor-pointer"
                                >
                                  Orders
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* CATEGORIES TAB */}
              {activeTab === 'categories' && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-7 rounded-xl border border-[#E5E5EC] bg-white divide-y divide-[#F0F0F5]">
                    {categories.map((cat) => {
                      const count = products.filter((p) => p.categoryId === cat.id).length;
                      return (
                        <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-[#0F0F14]">
                              {cat.name}{' '}
                              <span className="text-xs font-mono text-[#717182]">({count} items)</span>
                            </p>
                            <p className="text-xs text-[#525260] mt-0.5">{cat.description}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCat(cat);
                                setCatName(cat.name);
                                setCatDesc(cat.description);
                              }}
                              aria-label={`Edit ${cat.name}`}
                              className="p-1.5 text-[#525260] hover:text-[#6D28D9] cursor-pointer"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteCategory(cat.id)}
                              aria-label={`Delete ${cat.name}`}
                              className="p-1.5 text-[#525260] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <form
                    onSubmit={handleSaveCategory}
                    className="md:col-span-5 rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-5 space-y-3"
                  >
                    <h3 className="text-sm font-semibold text-[#0F0F14]">
                      {editingCat ? `Edit Category: ${editingCat.name}` : 'Add New Category'}
                    </h3>
                    <input
                      type="text"
                      required
                      value={catName}
                      onChange={(e) => setCatName(e.target.value)}
                      placeholder="Category name"
                      className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                    />
                    <textarea
                      rows={3}
                      value={catDesc}
                      onChange={(e) => setCatDesc(e.target.value)}
                      placeholder="Short category description"
                      className="w-full p-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 h-10 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold cursor-pointer"
                      >
                        {editingCat ? 'Update Category' : 'Add Category'}
                      </button>
                      {editingCat && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(null);
                            setCatName('');
                            setCatDesc('');
                          }}
                          className="h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-xs font-medium cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0F0F14]/50" onClick={() => setProductModalOpen(false)} />
          <form
            onSubmit={handleSaveProduct}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#E5E5EC] bg-white p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5EC]">
              <h2 className="font-display text-lg font-bold text-[#0F0F14]">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1 text-[#525260] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525260] mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Brand *</label>
                <input
                  type="text"
                  required
                  value={pBrand}
                  onChange={(e) => setPBrand(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Category *</label>
                <select
                  value={pCategoryId}
                  onChange={(e) => setPCategoryId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Price (USD) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={pDiscount}
                  onChange={(e) => setPDiscount(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Stock Quantity *</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={pStock}
                  onChange={(e) => setPStock(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Studio Fallback Icon</label>
                <select
                  value={pVisualType}
                  onChange={(e) => setPVisualType(e.target.value as VisualType)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                >
                  {VISUAL_TYPES.map((vt) => (
                    <option key={vt} value={vt}>
                      {vt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525260] mb-1">
                  Sizes / Options (comma separated)
                </label>
                <input
                  type="text"
                  value={pSizes}
                  onChange={(e) => setPSizes(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525260] mb-1">Description *</label>
                <textarea
                  rows={3}
                  required
                  value={pDescription}
                  onChange={(e) => setPDescription(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-medium text-[#525260]">
                  Product Image (Upload PNG/JPEG/WEBP or paste path/URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    placeholder="/uploads/... or leave empty for studio vector render"
                    className="flex-1 h-10 px-3 rounded-lg border border-[#E5E5EC] text-xs"
                  />
                  <label className="h-10 px-4 rounded-lg border border-[#E5E5EC] hover:border-[#6D28D9] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingImg ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-5 pt-1 text-xs font-medium text-[#0F0F14]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pTrending}
                    onChange={(e) => setPTrending(e.target.checked)}
                    className="accent-[#6D28D9]"
                  />
                  Trending
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pBestSeller}
                    onChange={(e) => setPBestSeller(e.target.checked)}
                    className="accent-[#6D28D9]"
                  />
                  Best Seller
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pNewArrival}
                    onChange={(e) => setPNewArrival(e.target.checked)}
                    className="accent-[#6D28D9]"
                  />
                  New Arrival
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E5E5EC] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="h-10 px-4 rounded-lg border border-[#E5E5EC] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct}
                className="h-10 px-5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold cursor-pointer"
              >
                {savingProduct ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspect Order Modal */}
      {inspectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0F0F14]/50" onClick={() => setInspectedOrder(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E5E5EC] bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5EC]">
              <div>
                <p className="font-mono text-sm font-bold text-[#0F0F14]">{inspectedOrder.orderNumber}</p>
                <p className="text-xs text-[#525260]">{new Date(inspectedOrder.createdAt).toLocaleString()}</p>
              </div>
              <button type="button" onClick={() => setInspectedOrder(null)} className="p-1 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs space-y-1 text-[#525260]">
              <p className="font-semibold text-[#0F0F14]">{inspectedOrder.customerName}</p>
              <p>
                {inspectedOrder.customerEmail} · {inspectedOrder.customerPhone}
              </p>
              <p>
                {inspectedOrder.deliveryAddress}, {inspectedOrder.city} {inspectedOrder.postalCode}
              </p>
            </div>

            <div className="border-t border-b border-[#E5E5EC] py-3 space-y-2">
              {inspectedOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-xs">
                  <span>
                    {item.quantity} × {item.productName}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    ${(item.unitPrice * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F0F14]">
                Total: ${inspectedOrder.total.toFixed(2)}
              </span>
              <select
                value={inspectedOrder.status}
                onChange={(e) =>
                  void handleUpdateOrderStatus(inspectedOrder.id, e.target.value as OrderStatus)
                }
                className="h-9 px-3 rounded-lg border border-[#E5E5EC] text-xs font-medium"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Customer Orders Modal */}
      {inspectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0F0F14]/50" onClick={() => setInspectedCustomer(null)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E5E5EC] bg-white p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5EC]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#0F0F14]">
                  {inspectedCustomer.fullName}
                </h3>
                <p className="text-xs text-[#525260]">{inspectedCustomer.email}</p>
              </div>
              <button type="button" onClick={() => setInspectedCustomer(null)} className="p-1 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {orders
                .filter(
                  (o) =>
                    o.userId === inspectedCustomer.id ||
                    o.customerEmail.toLowerCase() === inspectedCustomer.email.toLowerCase()
                )
                .map((o) => (
                  <div key={o.id} className="p-3 rounded-lg border border-[#E5E5EC] flex justify-between text-xs">
                    <div>
                      <p className="font-mono font-semibold text-[#0F0F14]">{o.orderNumber}</p>
                      <p className="text-[#525260]">
                        {new Date(o.createdAt).toLocaleDateString()} · {o.status}
                      </p>
                    </div>
                    <span className="font-mono font-semibold tabular-nums">${o.total.toFixed(2)}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
