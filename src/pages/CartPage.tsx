import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    shippingFee,
    discountAmount,
    cartTotal,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    updateCartQty,
    removeFromCart,
    config,
    navigate,
  } = useStore();

  const [couponCode, setCouponCode] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setApplying(true);
    const ok = await applyCoupon(couponCode.trim());
    setApplying(false);
    if (ok) setCouponCode('');
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-5">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="font-display text-3xl font-bold text-[#0F0F14]">Your shopping bag is empty</h1>
        <p className="text-sm text-[#525260] max-w-md mx-auto">
          Add curated clothing, botanical cosmetics, accessories, or electronics to begin checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="h-11 px-6 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E5E5EC]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#0F0F14]">Shopping Bag</h1>
          <p className="text-sm text-[#525260] mt-1 tabular-nums">
            {cart.reduce((s, i) => s + i.quantity, 0)} item(s) saved in your bag
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6D28D9] hover:text-[#5B21B6] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Continue Shopping</span>
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 rounded-xl border border-[#E5E5EC] bg-white divide-y divide-[#F0F0F5]">
          {cart.map((item) => (
            <div key={item.key} className="p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center">
              <button
                type="button"
                onClick={() => navigate({ page: 'product', slug: item.slug })}
                className="h-24 w-28 rounded-xl overflow-hidden border border-[#E5E5EC] shrink-0 cursor-pointer"
              >
                <ProductVisual
                  imageUrl={item.imageUrl}
                  visualType={item.visualType}
                  alt={item.name}
                  className="h-full w-full"
                />
              </button>

              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#525260]">{item.brand}</p>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'product', slug: item.slug })}
                  className="text-left font-display text-base font-semibold text-[#0F0F14] hover:text-[#6D28D9] cursor-pointer"
                >
                  {item.name}
                </button>
                <p className="text-xs text-[#525260] mt-1">
                  {[item.selectedSize && `Size: ${item.selectedSize}`, item.selectedColor && `Color: ${item.selectedColor}`]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                <p className="text-sm font-medium text-[#0F0F14] tabular-nums mt-2">
                  ${item.unitPrice.toFixed(2)} each
                </p>
              </div>

              <div className="flex items-center gap-4 self-end sm:self-center">
                <div className="inline-flex items-center rounded-lg border border-[#E5E5EC] h-10">
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.key, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="w-9 h-full flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-9 text-center text-sm font-semibold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartQty(item.key, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="w-9 h-full flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <span className="w-20 text-right text-sm font-semibold tabular-nums text-[#0F0F14]">
                  ${(item.unitPrice * item.quantity).toFixed(2)}
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.key)}
                  aria-label={`Remove ${item.name}`}
                  className="p-2 text-[#717182] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <aside className="lg:col-span-4 rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-6 space-y-5">
          <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Order Summary</h2>

          {appliedCoupon ? (
            <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-xs">
              <span className="font-medium text-[#5B21B6] flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5" />
                {appliedCoupon.code} applied
              </span>
              <button type="button" onClick={removeCoupon} className="text-[#5B21B6] hover:underline cursor-pointer">
                Remove
              </button>
            </div>
          ) : (
            <form onSubmit={handleApply} className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Coupon code (NOVA15, WELCOME10)"
                className="flex-1 h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-xs text-[#0F0F14] focus:outline-none focus:border-[#6D28D9]"
              />
              <button
                type="submit"
                disabled={applying}
                className="h-10 px-4 rounded-lg border border-[#E5E5EC] bg-white hover:border-[#6D28D9] text-xs font-semibold cursor-pointer"
              >
                {applying ? '...' : 'Apply'}
              </button>
            </form>
          )}

          <div className="space-y-2.5 text-sm pt-2 border-t border-[#E5E5EC]">
            <div className="flex justify-between text-[#525260]">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium text-[#0F0F14]">${cartSubtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-[#6D28D9]">
                <span>Promo Discount</span>
                <span className="tabular-nums font-medium">−${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#525260]">
              <span>Shipping (Free over ${config.freeShippingThreshold})</span>
              <span className="tabular-nums font-medium text-[#0F0F14]">
                {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
              </span>
            </div>
            <div className="pt-3 border-t border-[#E5E5EC] flex justify-between text-base font-bold text-[#0F0F14]">
              <span>Estimated Total</span>
              <span className="tabular-nums">${cartTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate({ page: 'checkout' })}
            className="w-full h-12 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
