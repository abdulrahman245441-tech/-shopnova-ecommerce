import { useEffect, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { getDiscountedPrice, useStore } from '../context/StoreContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';

export function QuickViewModal() {
  const { quickViewProduct, setQuickViewProduct, addToCart, navigate } = useStore();
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedSize(quickViewProduct.sizes[0] || '');
      setSelectedColor(quickViewProduct.colors[0]?.name || '');
      setQty(1);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  const activeColorHex =
    quickViewProduct.colors.find((c) => c.name === selectedColor)?.hex || quickViewProduct.colors[0]?.hex;
  const finalPrice = getDiscountedPrice(quickViewProduct);
  const outOfStock = quickViewProduct.stock <= 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-[#0F0F14]/50 backdrop-blur-[2px]"
        onClick={() => setQuickViewProduct(null)}
      />

      <div className="relative z-10 w-full max-w-3xl bg-white rounded-2xl border border-[#E5E5EC] shadow-2xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        <button
          type="button"
          onClick={() => setQuickViewProduct(null)}
          aria-label="Close quick view"
          className="absolute top-4 right-4 z-10 h-9 w-9 rounded-lg bg-white/90 border border-[#E5E5EC] flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-square md:aspect-auto bg-[#F7F7FA] min-h-[280px]">
          <ProductVisual
            imageUrl={quickViewProduct.images[0]}
            visualType={quickViewProduct.visualType}
            alt={quickViewProduct.name}
            accentHex={activeColorHex}
            preferStudioSvg={quickViewProduct.colors.length > 1 && selectedColor !== quickViewProduct.colors[0]?.name}
            className="h-full w-full"
          />
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <p className="text-xs text-[#525260]">
              {quickViewProduct.brand} · {quickViewProduct.categoryName}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#0F0F14] leading-tight">
              {quickViewProduct.name}
            </h2>

            <div className="flex items-center gap-3">
              <span className="text-xl font-semibold text-[#0F0F14] tabular-nums">
                ${finalPrice.toFixed(2)}
              </span>
              {quickViewProduct.discountPercent > 0 && (
                <span className="text-sm text-[#717182] line-through tabular-nums">
                  ${quickViewProduct.price.toFixed(2)}
                </span>
              )}
              <span className="text-xs text-[#525260] flex items-center gap-1 ml-auto">
                <Star className="h-3.5 w-3.5 fill-[#6D28D9] text-[#6D28D9]" />
                {quickViewProduct.rating.toFixed(1)} ({quickViewProduct.reviewCount})
              </span>
            </div>

            <p className="text-sm text-[#525260] leading-relaxed line-clamp-3">
              {quickViewProduct.description}
            </p>

            {quickViewProduct.colors.length > 0 && (
              <div className="pt-1">
                <p className="text-xs font-medium text-[#0F0F14] mb-2">
                  Color: <span className="text-[#525260]">{selectedColor}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.colors.map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSelectedColor(c.name)}
                      title={c.name}
                      className={`h-8 w-8 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                        selectedColor === c.name ? 'border-[#6D28D9] scale-105' : 'border-transparent ring-1 ring-[#E5E5EC]'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    >
                      {selectedColor === c.name && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {quickViewProduct.sizes.length > 0 && (
              <div>
                <p className="text-xs font-medium text-[#0F0F14] mb-2">Option / Size</p>
                <div className="flex flex-wrap gap-2">
                  {quickViewProduct.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        selectedSize === size
                          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6]'
                          : 'border-[#E5E5EC] text-[#0F0F14] hover:border-[#C4B5FD]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-2 border-t border-[#E5E5EC]">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-[#E5E5EC] h-11">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-10 h-full flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(quickViewProduct.stock || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="w-10 h-full flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  addToCart(quickViewProduct, qty, selectedSize, selectedColor, true);
                  setQuickViewProduct(null);
                }}
                className={`flex-1 h-11 rounded-lg text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                  outOfStock
                    ? 'bg-[#F1F1F6] text-[#8E8E9E] cursor-not-allowed'
                    : 'bg-[#6D28D9] hover:bg-[#5B21B6] text-white cursor-pointer'
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{outOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const slug = quickViewProduct.slug;
                setQuickViewProduct(null);
                navigate({ page: 'product', slug });
              }}
              className="w-full py-2 text-xs font-medium text-[#525260] hover:text-[#6D28D9] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <span>View full product specifications</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
