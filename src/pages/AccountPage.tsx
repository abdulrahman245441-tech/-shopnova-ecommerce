import React, { useState } from 'react';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import type { Order } from '../types/store.ts';

export function AccountPage() {
  const {
    route,
    navigate,
    customer,
    customerToken,
    customerOrders,
    loginCustomer,
    registerCustomer,
    logoutCustomer,
    setCustomer,
    products,
    wishlistIds,
    notify,
  } = useStore();

  const activeTab = (route.page === 'account' && route.tab) || 'profile';
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  // Login / Register state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Profile edit state
  const [editName, setEditName] = useState(customer?.fullName || '');
  const [editPhone, setEditPhone] = useState(customer?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // New Address state
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    if (authMode === 'login') {
      await loginCustomer(email, password);
    } else {
      await registerCustomer({ fullName, email, password, phone });
    }
    setAuthLoading(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    setSavingProfile(true);
    try {
      const res = await fetch('/api/account/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({ fullName: editName || customer?.fullName, phone: editPhone }),
      });
      const data = (await res.json()) as { user?: typeof customer; error?: string };
      if (!res.ok || !data.user) {
        notify('error', data.error || 'Could not update profile.');
      } else {
        setCustomer(data.user);
        notify('success', 'Profile updated.');
      }
    } catch {
      notify('error', 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerToken) return;
    try {
      const res = await fetch('/api/account/addresses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          label: addrLabel,
          fullName: addrName,
          phone: addrPhone,
          streetAddress: addrStreet,
          city: addrCity,
          postalCode: addrPostal,
          isDefault: true,
        }),
      });
      const data = (await res.json()) as { user?: typeof customer; error?: string };
      if (!res.ok || !data.user) {
        notify('error', data.error || 'Could not save address.');
      } else {
        setCustomer(data.user);
        setAddrName('');
        setAddrPhone('');
        setAddrStreet('');
        setAddrCity('');
        setAddrPostal('');
        notify('success', 'Address saved.');
      }
    } catch {
      notify('error', 'Failed to save address.');
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!customerToken) return;
    try {
      const res = await fetch(`/api/account/addresses/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      const data = (await res.json()) as { user?: typeof customer };
      if (res.ok && data.user) {
        setCustomer(data.user);
        notify('info', 'Address removed.');
      }
    } catch {
      notify('error', 'Failed to remove address.');
    }
  };

  const handleSetDefaultAddress = async (id: string) => {
    if (!customerToken) return;
    try {
      const res = await fetch(`/api/account/addresses/${encodeURIComponent(id)}/default`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      const data = (await res.json()) as { user?: typeof customer };
      if (res.ok && data.user) {
        setCustomer(data.user);
        notify('success', 'Default address updated.');
      }
    } catch {
      notify('error', 'Failed to update default address.');
    }
  };

  // If guest clicks Wishlist tab, show their guest wishlist alongside sign-in prompt
  if (!customer) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="max-w-md mx-auto rounded-2xl border border-[#E5E5EC] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-[#0F0F14]">
              {authMode === 'login' ? 'Sign In to ShopNova' : 'Create Customer Account'}
            </h1>
            <p className="text-sm text-[#525260]">
              Access order history, saved delivery addresses, and synced wishlist.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F4F4F8]">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                authMode === 'login' ? 'bg-white text-[#0F0F14] shadow-sm' : 'text-[#525260]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 rounded-md text-xs font-semibold cursor-pointer ${
                authMode === 'register' ? 'bg-white text-[#0F0F14] shadow-sm' : 'text-[#525260]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#525260] mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525260] mb-1">Phone (Optional)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 415 555 0199"
                    className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#525260] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#525260] mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full h-11 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {authLoading
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>

        {wishlistProducts.length > 0 && (
          <div className="pt-8 border-t border-[#E5E5EC]">
            <h2 className="font-display text-2xl font-bold text-[#0F0F14] mb-6">
              Saved Wishlist ({wishlistProducts.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5EC]">
        <div>
          <p className="text-xs font-medium text-[#6D28D9]">Customer Account</p>
          <h1 className="font-display text-3xl font-bold text-[#0F0F14]">{customer.fullName}</h1>
          <p className="text-sm text-[#525260]">{customer.email}</p>
        </div>
        <button
          type="button"
          onClick={logoutCustomer}
          className="h-10 px-4 rounded-lg border border-[#E5E5EC] hover:border-red-300 text-sm font-medium text-[#0F0F14] inline-flex items-center gap-2 self-start cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <aside className="lg:col-span-3 space-y-1">
          {(
            [
              { id: 'profile', label: 'Profile Settings', icon: User },
              { id: 'orders', label: `Order History (${customerOrders.length})`, icon: Package },
              { id: 'addresses', label: `Saved Addresses (${customer.addresses.length})`, icon: MapPin },
              { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate({ page: 'account', tab: item.id })}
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

        <div className="lg:col-span-9">
          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-xl border border-[#E5E5EC] bg-white p-6 space-y-4 max-w-xl"
            >
              <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Profile Details</h2>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editName || customer.fullName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={customer.email}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] bg-[#F8F8FB] text-sm text-[#717182]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={editPhone || customer.phone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="h-10 px-5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              {customerOrders.length === 0 ? (
                <div className="rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-10 text-center space-y-3">
                  <p className="font-display text-lg font-semibold text-[#0F0F14]">No orders yet</p>
                  <p className="text-sm text-[#525260]">Orders placed while signed in appear here.</p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'catalog' })}
                    className="h-10 px-5 rounded-lg bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              ) : (
                customerOrders.map((order) => (
                  <div key={order.id} className="rounded-xl border border-[#E5E5EC] bg-white p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#0F0F14]">{order.orderNumber}</p>
                        <p className="text-xs text-[#525260]">
                          Placed {new Date(order.createdAt).toLocaleDateString()} · Status: {order.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-base font-bold tabular-nums text-[#0F0F14]">
                          ${order.total.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedOrder(selectedOrder?.id === order.id ? null : order)
                          }
                          className="px-3 py-1.5 rounded-lg border border-[#E5E5EC] text-xs font-medium hover:border-[#6D28D9] cursor-pointer"
                        >
                          {selectedOrder?.id === order.id ? 'Hide Details' : 'Order Details'}
                        </button>
                      </div>
                    </div>

                    {selectedOrder?.id === order.id && (
                      <div className="pt-3 border-t border-[#E5E5EC] space-y-2 text-sm">
                        <p className="text-xs text-[#525260]">
                          Ship to: {order.deliveryAddress}, {order.city} {order.postalCode}
                        </p>
                        {order.items.map((item, i) => (
                          <div key={i} className="flex justify-between text-xs">
                            <span>
                              {item.quantity} × {item.productName}
                            </span>
                            <span className="tabular-nums font-medium">
                              ${(item.unitPrice * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'addresses' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                {customer.addresses.length === 0 ? (
                  <div className="rounded-xl border border-[#E5E5EC] p-6 text-sm text-[#525260]">
                    No saved addresses yet. Add one using the form.
                  </div>
                ) : (
                  customer.addresses.map((addr) => (
                    <div key={addr.id} className="rounded-xl border border-[#E5E5EC] bg-white p-5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
                          {addr.label} {addr.isDefault ? '· Default' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteAddress(addr.id)}
                          aria-label="Delete address"
                          className="text-[#717182] hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-[#0F0F14]">{addr.fullName}</p>
                      <p className="text-xs text-[#525260]">
                        {addr.streetAddress}, {addr.city} {addr.postalCode}
                      </p>
                      <p className="text-xs text-[#525260]">{addr.phone}</p>
                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => void handleSetDefaultAddress(addr.id)}
                          className="text-xs font-medium text-[#6D28D9] hover:underline pt-1 cursor-pointer"
                        >
                          Set as default
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleAddAddress} className="rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-5 space-y-3">
                <h3 className="text-sm font-semibold text-[#0F0F14] flex items-center gap-1.5">
                  <Plus className="h-4 w-4 text-[#6D28D9]" />
                  <span>Add New Address</span>
                </h3>
                <input
                  type="text"
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home, Office)"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  placeholder="Recipient Full Name"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                />
                <input
                  type="tel"
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="Phone Number"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                />
                <input
                  type="text"
                  required
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Street Address"
                  className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                    placeholder="City"
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={addrPostal}
                    onChange={(e) => setAddrPostal(e.target.value)}
                    placeholder="Postal Code"
                    className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full h-10 rounded-lg bg-[#0F0F14] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Save Address
                </button>
              </form>
            </div>
          )}

          {activeTab === 'wishlist' && (
            <div>
              {wishlistProducts.length === 0 ? (
                <div className="rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-10 text-center space-y-3">
                  <p className="font-display text-lg font-semibold text-[#0F0F14]">Your wishlist is empty</p>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'catalog' })}
                    className="h-10 px-5 rounded-lg bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
                  >
                    Discover Products
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
