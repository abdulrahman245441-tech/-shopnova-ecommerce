import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { getDiscountedPrice, useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import type { Review } from '../types/store.ts';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    reviews: globalReviews,
    navigate,
    addToCart,
    toggleWishlist,
    isWishlisted,
    customer,
    notify,
    refreshStorefront,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.slug === slug || p.id === slug),
    [products, slug]
  );

  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [activeSlide, setActiveSlide] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [productReviews, setProductReviews] = useState<Review[]>([]);

  // Write a review state
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedSize(product.sizes[0] || '');
      setSelectedColor(product.colors[0]?.name || '');
      setActiveSlide(0);
      setQty(1);
      setProductReviews(globalReviews.filter((r) => r.productId === product.id));
    }
  }, [product, globalReviews]);

  useEffect(() => {
    if (customer && !revAuthor) {
      setRevAuthor(customer.fullName);
    }
  }, [customer, revAuthor]);

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#0F0F14]">Product not found</h1>
        <p className="text-sm text-[#525260]">
          This item may have been removed or renamed in the catalog.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  const finalPrice = getDiscountedPrice(product);
  const outOfStock = product.stock <= 0;
  const wishlisted = isWishlisted(product.id);
  const activeColorHex =
    product.colors.find((c) => c.name === selectedColor)?.hex || product.colors[0]?.hex || '#18181B';

  // Multi-angle gallery: studio photography (if present) + color-reactive studio silhouette + secondary detail frame
  const gallerySlides: Array<{ id: string; label: string; imageUrl?: string; preferSvg: boolean }> = [
    ...(product.images[0]
      ? [{ id: 'photo-main', label: 'Editorial View', imageUrl: product.images[0], preferSvg: false }]
      : []),
    { id: 'studio-color', label: 'Colorway Render', imageUrl: undefined, preferSvg: true },
    ...(product.images[1]
      ? [{ id: 'photo-alt', label: 'Detail View', imageUrl: product.images[1], preferSvg: false }]
      : []),
  ];

  const currentSlide = gallerySlides[activeSlide] || gallerySlides[0];
  const relatedProducts = products
    .filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id)
    .slice(0, 4);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(product.slug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: revAuthor,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const data = (await res.json()) as { review?: Review; error?: string };
      if (!res.ok || !data.review) {
        notify('error', data.error || 'Could not post review.');
      } else {
        setProductReviews((prev) => [data.review!, ...prev]);
        setRevTitle('');
        setRevComment('');
        notify('success', 'Thank you — your review is live.');
        void refreshStorefront();
      }
    } catch {
      notify('error', 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#525260] mb-6" aria-label="Breadcrumb">
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="inline-flex items-center gap-1 hover:text-[#0F0F14] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Catalog</span>
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog', category: product.categorySlug })}
          className="hover:text-[#0F0F14] cursor-pointer"
        >
          {product.categoryName}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#0F0F14] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main Contiguous PDP Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Multi-Image Gallery */}
        <div className="lg:col-span-7 space-y-4">
          <div className="aspect-[4/3] w-full rounded-2xl border border-[#E5E5EC] overflow-hidden bg-[#F7F7FA]">
            <ProductVisual
              imageUrl={currentSlide?.imageUrl}
              visualType={product.visualType}
              alt={`${product.name} - ${currentSlide?.label}`}
              accentHex={activeColorHex}
              preferStudioSvg={currentSlide?.preferSvg}
              className="h-full w-full"
            />
          </div>

          <div className="grid grid-cols-4 gap-3">
            {gallerySlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setActiveSlide(idx)}
                className={`aspect-[4/3] rounded-xl border overflow-hidden cursor-pointer transition-all ${
                  activeSlide === idx
                    ? 'border-[#6D28D9] ring-2 ring-[#6D28D9]/20'
                    : 'border-[#E5E5EC] opacity-80 hover:opacity-100'
                }`}
              >
                <ProductVisual
                  imageUrl={slide.imageUrl}
                  visualType={product.visualType}
                  alt={slide.label}
                  accentHex={activeColorHex}
                  preferStudioSvg={slide.preferSvg}
                  className="h-full w-full"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Sticky Purchase Module */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-2xl border border-[#E5E5EC] bg-white p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#525260]">
              <span>
                {product.brand} · {product.categoryName}
              </span>
              {product.isDemo && <span>Demo Catalog Item</span>}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F0F14] leading-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex items-center gap-1 text-xs">
                <Star className="h-4 w-4 fill-[#6D28D9] text-[#6D28D9]" />
                <span className="font-semibold text-[#0F0F14] tabular-nums">{product.rating.toFixed(1)}</span>
                <span className="text-[#525260] tabular-nums">({productReviews.length} reviews)</span>
              </div>
              <span aria-hidden="true" className="text-[#D4D4DF]">|</span>
              <span
                className={`text-xs font-medium ${
                  outOfStock ? 'text-red-600' : product.stock <= 5 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {outOfStock
                  ? 'Out of stock'
                  : product.stock <= 5
                    ? `Low stock (${product.stock} left)`
                    : `In stock (${product.stock} available)`}
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-5 border-b border-[#E5E5EC]">
            <span className="font-display text-3xl font-bold text-[#0F0F14] tabular-nums">
              ${finalPrice.toFixed(2)}
            </span>
            {product.discountPercent > 0 && (
              <>
                <span className="text-base text-[#717182] line-through tabular-nums">
                  ${product.price.toFixed(2)}
                </span>
                <span className="text-xs font-semibold text-[#6D28D9]">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[#525260] leading-relaxed">{product.description}</p>

          {product.colors.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F0F14]">
                Color: <span className="font-normal text-[#525260]">{selectedColor}</span>
              </p>
              <div className="flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => {
                      setSelectedColor(c.name);
                      const svgIdx = gallerySlides.findIndex((s) => s.preferSvg);
                      if (svgIdx >= 0 && c.name !== product.colors[0]?.name) {
                        setActiveSlide(svgIdx);
                      }
                    }}
                    title={c.name}
                    aria-label={`Select color ${c.name}`}
                    className={`h-9 w-9 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                      selectedColor === c.name
                        ? 'border-[#6D28D9] scale-105'
                        : 'border-transparent ring-1 ring-[#D4D4DF]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  >
                    {selectedColor === c.name && <Check className="h-4 w-4 text-white drop-shadow" />}
                  </button>
                ))}
              </div>
            </div>
          )}

          {product.sizes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F0F14]">Option / Size</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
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

          {/* Quantity + CTAs */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center rounded-lg border border-[#E5E5EC] h-12">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-11 h-full flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center text-sm font-semibold tabular-nums">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="Increase quantity"
                  className="w-11 h-full flex items-center justify-center text-[#525260] hover:text-[#0F0F14] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={outOfStock}
                onClick={() => addToCart(product, qty, selectedSize, selectedColor, true)}
                className={`flex-1 h-12 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors ${
                  outOfStock
                    ? 'bg-[#F1F1F6] text-[#8E8E9E] cursor-not-allowed'
                    : 'bg-[#0F0F14] hover:bg-[#6D28D9] text-white cursor-pointer'
                }`}
              >
                <ShoppingBag className="h-4 w-4" />
                <span>{outOfStock ? 'Out of Stock' : 'Add to Bag'}</span>
              </button>

              <button
                type="button"
                onClick={() => void toggleWishlist(product.id)}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                className={`h-12 w-12 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  wishlisted
                    ? 'bg-[#F5F3FF] border-[#6D28D9] text-[#6D28D9]'
                    : 'border-[#E5E5EC] text-[#525260] hover:text-[#0F0F14]'
                }`}
              >
                <Heart className={`h-5 w-5 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                addToCart(product, qty, selectedSize, selectedColor, false);
                navigate({ page: 'checkout' });
              }}
              className={`w-full h-12 rounded-lg text-sm font-semibold transition-colors ${
                outOfStock
                  ? 'bg-[#F1F1F6] text-[#8E8E9E] cursor-not-allowed'
                  : 'bg-[#6D28D9] hover:bg-[#5B21B6] text-white cursor-pointer'
              }`}
            >
              Buy Now
            </button>
          </div>

          {product.highlights.length > 0 && (
            <div className="pt-4 border-t border-[#E5E5EC] space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#525260]">Specifications</p>
              <ul className="space-y-1.5 text-sm text-[#0F0F14]">
                {product.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-4 border-t border-[#E5E5EC] grid grid-cols-2 gap-3 text-xs text-[#525260]">
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#6D28D9]" />
              <span>Ships in 24–48 hours</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#6D28D9]" />
              <span>30-day easy returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-16 pt-12 border-t border-[#E5E5EC] grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#0F0F14]">Customer Reviews</h2>
            <p className="text-sm text-[#525260] mt-1">
              {product.rating.toFixed(1)} average rating across {productReviews.length} review(s).
            </p>
          </div>

          <form onSubmit={handleSubmitReview} className="rounded-xl border border-[#E5E5EC] bg-[#FAFAFC] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F0F14]">Write a Review</h3>
            <div>
              <label className="block text-xs font-medium text-[#525260] mb-1">Your Name</label>
              <input
                type="text"
                required
                value={revAuthor}
                onChange={(e) => setRevAuthor(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525260] mb-1">Rating</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className="p-1 cursor-pointer"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= revRating ? 'fill-[#6D28D9] text-[#6D28D9]' : 'text-[#D4D4DF]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525260] mb-1">Headline</label>
              <input
                type="text"
                required
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="Summarise your experience"
                className="w-full h-10 px-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#525260] mb-1">Review</label>
              <textarea
                rows={3}
                required
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="How does it fit, perform, or feel?"
                className="w-full p-3 rounded-lg border border-[#E5E5EC] bg-white text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="h-10 px-5 rounded-lg bg-[#0F0F14] hover:bg-[#6D28D9] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {submittingReview ? 'Submitting...' : 'Post Review'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          {productReviews.length === 0 ? (
            <div className="rounded-xl border border-[#E5E5EC] p-8 text-center text-sm text-[#525260]">
              No reviews yet for this edition. Share the first review using the form.
            </div>
          ) : (
            productReviews.map((r) => (
              <div key={r.id} className="rounded-xl border border-[#E5E5EC] bg-white p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-[#6D28D9] text-[#6D28D9]" />
                    ))}
                  </div>
                  <span className="text-xs text-[#717182] tabular-nums">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-[#0F0F14]">{r.title}</h4>
                <p className="text-sm text-[#525260] leading-relaxed">{r.comment}</p>
                <p className="text-xs text-[#717182] pt-1">
                  {r.authorName} · {r.isDemo ? 'Sample Demo Review' : 'Customer Review'}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#E5E5EC]">
          <h2 className="font-display text-2xl font-bold text-[#0F0F14] mb-6">
            Related in {product.categoryName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
