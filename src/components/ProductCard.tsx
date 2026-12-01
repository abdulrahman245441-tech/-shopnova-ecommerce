import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { getDiscountedPrice, useStore } from '../context/StoreContext.tsx';
import type { Product } from '../types/store.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { navigate, addToCart, toggleWishlist, isWishlisted, setQuickViewProduct } = useStore();
  const finalPrice = getDiscountedPrice(product);
  const wishlisted = isWishlisted(product.id);
  const outOfStock = product.stock <= 0;

  // Maximum 1 clean text indicator (no pill spam)
  const statusLabel = outOfStock
    ? 'Out of stock'
    : product.discountPercent > 0
      ? `Save ${product.discountPercent}%`
      : product.isNewArrival
        ? 'New arrival'
        : null;

  return (
    <article className="group flex flex-col bg-white rounded-xl border border-[#E5E5EC] overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-12px_rgba(15,15,20,0.12)]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F7F7FA]">
        <button
          type="button"
          onClick={() => navigate({ page: 'product', slug: product.slug })}
          className="block h-full w-full text-left cursor-pointer"
          aria-label={`View ${product.name}`}
        >
          <ProductVisual
            imageUrl={product.images[0]}
            visualType={product.visualType}
            alt={product.name}
            accentHex={product.colors[0]?.hex}
            className="h-full w-full"
          />
        </button>

        {statusLabel && (
          <span
            className={`absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide ${
              outOfStock
                ? 'bg-[#0F0F14] text-white'
                : product.discountPercent > 0
                  ? 'bg-[#6D28D9] text-white'
                  : 'bg-white/95 text-[#0F0F14] border border-[#E5E5EC]'
            }`}
          >
            {statusLabel}
          </span>
        )}

        <div className="absolute top-3 right-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => void toggleWishlist(product.id)}
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`h-9 w-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
              wishlisted
                ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                : 'bg-white/95 border-[#E5E5EC] text-[#0F0F14] hover:text-[#6D28D9]'
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            aria-label={`Quick view ${product.name}`}
            className="h-9 w-9 rounded-lg bg-white/95 border border-[#E5E5EC] text-[#0F0F14] hover:text-[#6D28D9] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-xs text-[#525260] truncate">
            {product.brand} · {product.categoryName}
          </p>
          <button
            type="button"
            onClick={() => navigate({ page: 'product', slug: product.slug })}
            className="text-left block w-full cursor-pointer"
          >
            <h3 className="text-[15px] font-semibold text-[#0F0F14] leading-snug line-clamp-2 group-hover:text-[#6D28D9] transition-colors">
              {product.name}
            </h3>
          </button>
          <div className="flex items-center gap-1.5 text-xs text-[#525260]">
            <Star className="h-3.5 w-3.5 fill-[#6D28D9] text-[#6D28D9]" />
            <span className="font-medium text-[#0F0F14] tabular-nums">{product.rating.toFixed(1)}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">({product.reviewCount})</span>
          </div>
        </div>

        <div className="pt-2 border-t border-[#F1F1F6] flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-[#0F0F14] tabular-nums">
              ${finalPrice.toFixed(2)}
            </span>
            {product.discountPercent > 0 && (
              <span className="text-xs text-[#717182] line-through tabular-nums">
                ${product.price.toFixed(2)}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            className={`h-9 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              outOfStock
                ? 'bg-[#F1F1F6] text-[#8E8E9E] cursor-not-allowed'
                : 'bg-[#0F0F14] hover:bg-[#6D28D9] text-white cursor-pointer'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{outOfStock ? 'Sold out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
