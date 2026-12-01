import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';

export function CartDrawer() {
  const {
    isCartOpen,
    setIsCartOpen,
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

  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  if (!isCartOpen) return null;

  const remainingForFreeShipping = Math.max(0, config.freeShippingThreshold - cartSubtotal);
  const shippingProgress = Math.min(100, (cartSubtotal / config.freeShippingThreshold) * 100);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    const ok = await applyCoupon(couponInput.trim());
    setApplying(false);
    if (ok) setCouponInput('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="fixed inset-0 bg-[#0F0F14]/45 backdrop-blur-[2px]"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-[#E5E5EC]">
        <div className="px-6 py-4 border-b border-[#E5E5EC] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#6D28D9]" />
            <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Shopping Bag</h2>
            <span className="text-xs text-[#525260] tabular-nums">({cart.reduce((s, i) => s + i.quantity, 0)})</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close shopping bag"
            className="h-9 w-9 rounded-lg hover:bg-[#F8F8FB] flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F8F8FB] border-b border-[#E5E5EC]">
            <p className="text-xs text-[#0F0F14] font-medium mb-1.5">
              {remainingForFreeShipping === 0
                ? 'You have unlocked complimentary standard shipping.'
                : `Add $${remainingForFreeShipping.toFixed(2)} more for complimentary standard shipping.`}
            </p>
            <div className="h-1.5 w-full rounded-full bg-[#E5E5EC] overflow-hidden">
              <div
                className="h-full bg-[#6D28D9] transition-all duration-300"
                style={{ width: `${shippingProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <div className="h-14 w-14 rounded-2xl bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
                <ShoppingBag className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <p className="font-display text-base font-semibold text-[#0F0F14]">Your bag is empty</p>
                <p className="text-sm text-[#525260] max-w-xs">
                  Explore our curated clothing, botanical cosmetics, accessories, and electronics.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate({ page: 'catalog' });
                }}
                className="px-5 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Browse Catalog
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F0F0F5]">
              {cart.map((item) => (
                <li key={item.key} className="py-4 flex gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCartOpen(false);
                      navigate({ page: 'product', slug: item.slug });
                    }}
                    className="h-20 w-20 rounded-lg overflow-hidden border border-[#E5E5EC] shrink-0 cursor-pointer"
                  >
                    <ProductVisual
                      imageUrl={item.imageUrl}
                      visualType={item.visualType}
                      alt={item.name}
                      className="h-full w-full"
                    />
                  </button>

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F0F14] truncate">{item.name}</p>
                        <p className="text-xs text-[#525260] mt-0.5">
                          {[item.selectedSize, item.selectedColor].filter(Boolean).join(' · ') || item.brand}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#717182] hover:text-red-600 p-1 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-[#E5E5EC]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="h-8 w-8 flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-semibold tabular-nums text-[#0F0F14]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="h-8 w-8 flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-semibold tabular-nums text-[#0F0F14]">
                        ${(item.unitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#E5E5EC] p-6 bg-[#FAFAFC] space-y-4">
            {appliedCoupon ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-xs">
                <span className="font-medium text-[#5B21B6] flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" />
                  {appliedCoupon.code} applied
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-[#5B21B6] hover:underline font-medium cursor-pointer"
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Promo code (e.g. NOVA15)"
                  className="flex-1 h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-xs text-[#0F0F14] placeholder:text-[#717182] focus:outline-none focus:border-[#6D28D9]"
                />
                <button
                  type="submit"
                  disabled={applying}
                  className="h-10 px-4 rounded-lg border border-[#E5E5EC] bg-white hover:border-[#6D28D9] text-xs font-semibold text-[#0F0F14] transition-colors cursor-pointer"
                >
                  {applying ? 'Applying...' : 'Apply'}
                </button>
              </form>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#525260]">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#0F0F14]">${cartSubtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#6D28D9]">
                  <span>Discount</span>
                  <span className="tabular-nums font-medium">−${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#525260]">
                <span>Shipping</span>
                <span className="tabular-nums font-medium text-[#0F0F14]">
                  {shippingFee === 0 ? 'Free' : `$${shippingFee.toFixed(2)}`}
                </span>
              </div>
              <div className="pt-2 border-t border-[#E5E5EC] flex justify-between text-base font-semibold text-[#0F0F14]">
                <span>Total</span>
                <span className="tabular-nums">${cartTotal.toFixed(2)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate({ page: 'cart' });
                }}
                className="h-11 rounded-lg border border-[#E5E5EC] bg-white hover:bg-[#F8F8FB] text-sm font-medium text-[#0F0F14] transition-colors cursor-pointer"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate({ page: 'checkout' });
                }}
                className="h-11 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
