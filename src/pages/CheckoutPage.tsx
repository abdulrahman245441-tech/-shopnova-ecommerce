import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, CreditCard, Landmark, PackageCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { Order, PaymentMethod } from '../types/store.ts';

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    shippingFee,
    discountAmount,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    clearCart,
    customer,
    customerToken,
    refreshStorefront,
    refreshCustomerOrders,
    navigate,
    notify,
  } = useStore();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [couponInput, setCouponInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (customer) {
      const defAddr = customer.addresses.find((a) => a.isDefault) || customer.addresses[0];
      setFullName((v) => v || defAddr?.fullName || customer.fullName);
      setEmail((v) => v || customer.email);
      setPhone((v) => v || defAddr?.phone || customer.phone || '');
      if (defAddr) {
        setAddress((v) => v || defAddr.streetAddress);
        setCity((v) => v || defAddr.city);
        setPostalCode((v) => v || defAddr.postalCode);
      }
    }
  }, [customer]);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Valid email address is required.';
    if (phone.trim().length < 6) next.phone = 'Valid phone number is required.';
    if (address.trim().length < 5) next.address = 'Complete street delivery address is required.';
    if (city.trim().length < 2) next.city = 'City is required.';
    if (postalCode.trim().length < 3) next.postalCode = 'Postal code is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      notify('error', 'Please review the highlighted checkout fields.');
      return;
    }
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) headers.Authorization = `Bearer ${customerToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName: fullName.trim(),
          customerEmail: email.trim(),
          customerPhone: phone.trim(),
          deliveryAddress: address.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          paymentMethod,
          couponCode: appliedCoupon?.code || undefined,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor,
          })),
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        notify('error', data.error || 'Could not submit order.');
      } else {
        setPlacedOrder(data.order);
        clearCart();
        void refreshStorefront();
        void refreshCustomerOrders();
        notify('success', `Order ${data.order.orderNumber} placed successfully.`);
      }
    } catch {
      notify('error', 'Network error while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14">
        <div className="rounded-2xl border border-[#E5E5EC] bg-white p-6 sm:p-10 space-y-6">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
              <PackageCheck className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">
                Order Recorded · Demo Storefront
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F0F14] mt-1">
                Order {placedOrder.orderNumber} Confirmed
              </h1>
              <p className="text-sm text-[#525260] mt-1">
                Receipt sent to {placedOrder.customerEmail}. Status: <strong className="text-[#0F0F14]">{placedOrder.status}</strong>.
              </p>
            </div>
          </div>

          {placedOrder.paymentMethod === 'gateway_pending' && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex gap-3 text-xs text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p>
                <strong>Payment Gateway Integration Pending:</strong> No card charge was processed. This order was saved with status{' '}
                <span className="font-mono">pending_integration</span> until live payment provider keys are configured.
              </p>
            </div>
          )}

          {placedOrder.paymentMethod === 'bank_transfer' && (
            <div className="rounded-xl border border-[#E5E5EC] bg-[#F8F8FB] p-4 text-xs text-[#0F0F14] space-y-1">
              <p className="font-semibold">Bank Transfer Instructions (Demo)</p>
              <p className="text-[#525260]">
                Beneficiary: ShopNova Retail Demo · Reference: <span className="font-mono">{placedOrder.orderNumber}</span>
              </p>
            </div>
          )}

          <div className="border-t border-b border-[#E5E5EC] py-4 space-y-3">
            {placedOrder.items.map((item, idx) => (
              <div key={`${item.productId}-${idx}`} className="flex justify-between text-sm">
                <span className="text-[#0F0F14]">
                  {item.quantity} × {item.productName}
                  {(item.selectedSize || item.selectedColor) && (
                    <span className="text-xs text-[#525260]">
                      {' '}
                      ({[item.selectedSize, item.selectedColor].filter(Boolean).join(', ')})
                    </span>
                  )}
                </span>
                <span className="font-semibold tabular-nums text-[#0F0F14]">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#525260]">
              <span>Subtotal</span>
              <span className="tabular-nums">${placedOrder.subtotal.toFixed(2)}</span>
            </div>
            {placedOrder.discountAmount > 0 && (
              <div className="flex justify-between text-[#6D28D9]">
                <span>Discount ({placedOrder.couponCode})</span>
                <span className="tabular-nums">−${placedOrder.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#525260]">
              <span>Shipping</span>
              <span className="tabular-nums">
                {placedOrder.shippingFee === 0 ? 'Free' : `$${placedOrder.shippingFee.toFixed(2)}`}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E5E5EC] flex justify-between text-base font-bold text-[#0F0F14]">
              <span>Total</span>
              <span className="tabular-nums">${placedOrder.total.toFixed(2)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate({ page: 'catalog' })}
              className="h-11 px-5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold cursor-pointer"
            >
              Continue Shopping
            </button>
            {customer && (
              <button
                type="button"
                onClick={() => navigate({ page: 'account', tab: 'orders' })}
                className="h-11 px-5 rounded-lg border border-[#E5E5EC] hover:border-[#6D28D9] text-sm font-medium text-[#0F0F14] cursor-pointer"
              >
                View Order History
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F0F14]">Your bag is empty</h1>
        <p className="text-sm text-[#525260]">Add products before proceeding to checkout.</p>
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="h-11 px-6 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
        >
          Browse Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'cart' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525260] hover:text-[#0F0F14] mb-6 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Shopping Bag</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-[#E5E5EC] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl font-bold text-[#0F0F14]">Delivery & Contact</h1>
              <span className="text-xs text-[#525260]">Demo Checkout</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525260] mb-1">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Email Address *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@example.com"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Phone Number *</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1 415 555 0199"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#525260] mb-1">Complete Delivery Address *</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="123 Market Street, Apt 8C"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">City *</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="San Francisco"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#525260] mb-1">Postal Code *</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="94105"
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm focus:outline-none focus:border-[#6D28D9]"
                />
                {errors.postalCode && <p className="text-xs text-red-600 mt-1">{errors.postalCode}</p>}
              </div>
            </div>
          </div>

          {/* Payment Method Selection */}
          <div className="rounded-xl border border-[#E5E5EC] bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Payment Method</h2>

            <div className="space-y-3">
              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'cod' ? 'border-[#6D28D9] bg-[#F5F3FF]/50' : 'border-[#E5E5EC]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  className="mt-1 accent-[#6D28D9]"
                />
                <Truck className="h-5 w-5 text-[#6D28D9] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F0F14]">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#525260] mt-0.5">
                    Pay ${cartTotal.toFixed(2)} in cash or mobile terminal when your courier delivers the order.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'bank_transfer' ? 'border-[#6D28D9] bg-[#F5F3FF]/50' : 'border-[#E5E5EC]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'bank_transfer'}
                  onChange={() => setPaymentMethod('bank_transfer')}
                  className="mt-1 accent-[#6D28D9]"
                />
                <Landmark className="h-5 w-5 text-[#6D28D9] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F0F14]">Bank Transfer (Demo Option)</p>
                  <p className="text-xs text-[#525260] mt-0.5">
                    Receive demo wire reference details on confirmation. No live funds are moved.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                  paymentMethod === 'gateway_pending' ? 'border-[#6D28D9] bg-[#F5F3FF]/50' : 'border-[#E5E5EC]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'gateway_pending'}
                  onChange={() => setPaymentMethod('gateway_pending')}
                  className="mt-1 accent-[#6D28D9]"
                />
                <CreditCard className="h-5 w-5 text-[#6D28D9] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#0F0F14]">
                    Online Payment Gateway (Integration Pending)
                  </p>
                  <p className="text-xs text-[#525260] mt-0.5">
                    Placeholder for Stripe / PayPal / card processor. No real payment is processed until live provider credentials are connected.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Confirming Order...' : `Place Order · $${cartTotal.toFixed(2)}`}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-5 rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Order Summary</h2>

          <ul className="divide-y divide-[#E5E5EC] max-h-80 overflow-y-auto">
            {cart.map((item) => (
              <li key={item.key} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-[#0F0F14] truncate">{item.name}</p>
                  <p className="text-xs text-[#525260]">
                    Qty {item.quantity}
                    {item.selectedSize ? ` · ${item.selectedSize}` : ''}
                    {item.selectedColor ? ` · ${item.selectedColor}` : ''}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-[#0F0F14]">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>
              </li>
            ))}
          </ul>

          {!appliedCoupon ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Promo code (e.g. NOVA15)"
                className="flex-1 h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-xs"
              />
              <button
                type="button"
                onClick={() => void applyCoupon(couponInput)}
                className="h-10 px-4 rounded-lg border border-[#E5E5EC] bg-white hover:border-[#6D28D9] text-xs font-semibold cursor-pointer"
              >
                Apply
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-[#F5F3FF] text-[#5B21B6]">
              <span>Coupon {appliedCoupon.code} applied</span>
              <button type="button" onClick={removeCoupon} className="underline cursor-pointer">
                Remove
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-[#E5E5EC] space-y-2 text-sm">
            <div className="flex justify-between text-[#525260]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#0F0F14]">${cartSubtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#6D28D9]">
                <span>Discount</span>
                <span className="tabular-nums">−${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#525260]">
              <span>Shipping</span>
              <span className="tabular-nums font-medium text-[#0F0F14]">
                {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
              </span>
            </div>
            <div className="pt-2 border-t border-[#E5E5EC] flex justify-between text-base font-bold text-[#0F0F14]">
              <span>Total</span>
              <span className="tabular-nums">${cartTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="rounded-lg border border-[#E5E5EC] bg-white p-3 text-xs text-[#525260] flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-[#6D28D9] shrink-0 mt-0.5" />
            <span>
              Orders are saved directly to the storefront backend database in Demo Local Server mode.
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
