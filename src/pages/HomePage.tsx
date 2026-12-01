import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, ShieldCheck, Star, Truck } from 'lucide-react';
import { HERO_IMAGE } from '../data/seedCatalog.ts';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

type CollectionTab = 'trending' | 'bestsellers' | 'new' | 'offers';

export function HomePage() {
  const { navigate, categories, products, reviews, config, loadingStore, notify } = useStore();
  const [activeTab, setActiveTab] = useState<CollectionTab>('trending');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);

  const tabProducts = useMemo(() => {
    if (activeTab === 'trending') {
      return products.filter((p) => p.isTrending).slice(0, 4);
    }
    if (activeTab === 'bestsellers') {
      return products.filter((p) => p.isBestSeller).slice(0, 4);
    }
    if (activeTab === 'new') {
      return products.filter((p) => p.isNewArrival).slice(0, 4);
    }
    return products.filter((p) => p.discountPercent > 0).slice(0, 4);
  }, [activeTab, products]);

  const featuredReviews = useMemo(() => reviews.slice(0, 3), [reviews]);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubmittingNewsletter(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        notify('error', data.error || 'Subscription failed.');
      } else {
        notify('success', data.message || 'Subscribed to ShopNova.');
        setNewsletterEmail('');
      }
    } catch {
      notify('error', 'Unable to connect to server.');
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  return (
    <div>
      {/* 1. Editorial Hero Showcase */}
      <section className="border-b border-[#E5E5EC] bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
              <div className="space-y-4">
                <p className="text-xs font-medium tracking-wider uppercase text-[#6D28D9]">
                  Curated Multi-Category Storefront
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#0F0F14] leading-[1.08] [text-wrap:balance]">
                  Everyday essentials, tailored with quiet precision.
                </h1>
                <p className="text-base text-[#525260] leading-relaxed max-w-md">
                  Discover minimalist outerwear, clean botanical skincare, titanium accessories, and studio-grade electronics in one cohesive catalog.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'catalog' })}
                  className="h-12 px-6 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'catalog', filter: 'offers' })}
                  className="h-12 px-5 rounded-lg border border-[#E5E5EC] bg-white hover:border-[#6D28D9] text-sm font-medium text-[#0F0F14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Seasonal Offers
                </button>
              </div>

              <div className="pt-4 border-t border-[#F0F0F5] flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#525260]">
                <span>Free shipping over ${config.freeShippingThreshold}</span>
                <span aria-hidden="true">·</span>
                <span>Code NOVA15 for 15% off</span>
                <span aria-hidden="true">·</span>
                <span>Demo Store Showcase</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] sm:min-h-[380px] lg:min-h-[440px] rounded-2xl overflow-hidden border border-[#E5E5EC] bg-[#F5F5F7]">
                <img
                  src={HERO_IMAGE}
                  alt="ShopNova curated collection featuring tailored wool coat, botanical serum, wireless headphones, and titanium watch"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-[#0F0F14]/75 via-[#0F0F14]/30 to-transparent flex items-end justify-between gap-4">
                  <div className="text-white">
                    <p className="text-xs text-white/80">Winter Archive · 24 Curated Editions</p>
                    <p className="font-display text-lg font-semibold">Four Departments. One Unified Aesthetic.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate({ page: 'catalog', filter: 'new' })}
                    className="px-4 py-2 rounded-lg bg-white text-[#0F0F14] hover:bg-[#F5F3FF] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    New Arrivals
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Categories */}
      <section className="py-14 lg:py-18 border-b border-[#E5E5EC] bg-[#FAFAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F0F14] tracking-tight">
                Shop by Department
              </h2>
              <p className="text-sm text-[#525260] mt-1">
                Explore clothing, cosmetics, accessories, and electronics built for daily longevity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'catalog' })}
              className="text-sm font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>View full catalog</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.slice(0, 4).map((cat) => {
              const count = products.filter((p) => p.categoryId === cat.id || p.categorySlug === cat.slug).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigate({ page: 'catalog', category: cat.slug })}
                  className="group text-left bg-white rounded-xl border border-[#E5E5EC] overflow-hidden hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#F2F2F6]">
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-sm font-medium text-[#525260]">
                        {cat.name}
                      </div>
                    )}
                  </div>
                  <div className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-semibold text-[#0F0F14] group-hover:text-[#6D28D9] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-xs text-[#525260] truncate mt-0.5">{cat.description}</p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#525260] shrink-0">
                      {count} items
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Curated Products (Trending / Best Sellers / New Arrivals / Special Offers) */}
      <section className="py-14 lg:py-20 bg-white border-b border-[#E5E5EC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F0F14] tracking-tight">
                Curated Selections
              </h2>
              <p className="text-sm text-[#525260] mt-1">
                Sample demonstration products across all four departments.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F4F4F8] border border-[#E5E5EC]">
              {(
                [
                  { id: 'trending', label: 'Trending' },
                  { id: 'bestsellers', label: 'Best Sellers' },
                  { id: 'new', label: 'New Arrivals' },
                  { id: 'offers', label: 'Special Offers' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-white text-[#0F0F14] shadow-sm'
                      : 'text-[#525260] hover:text-[#0F0F14]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingStore ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-[#E5E5EC] p-4 space-y-3 animate-pulse">
                  <div className="aspect-[4/3] bg-[#F2F2F6] rounded-lg" />
                  <div className="h-3 w-1/2 bg-[#F2F2F6] rounded" />
                  <div className="h-4 w-3/4 bg-[#F2F2F6] rounded" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {tabProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() =>
                navigate({
                  page: 'catalog',
                  filter: activeTab,
                })
              }
              className="h-11 px-6 rounded-lg border border-[#E5E5EC] bg-white hover:border-[#6D28D9] text-sm font-medium text-[#0F0F14] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Browse all {products.length} products</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4. Verified Customer Reviews + Trust + Newsletter */}
      <section className="py-14 lg:py-20 bg-[#FAFAFC]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Customer Reviews */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0F0F14] tracking-tight">
                  Customer Perspectives
                </h2>
                <p className="text-sm text-[#525260] mt-1">
                  Sample storefront reviews from verified demonstration orders.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredReviews.map((rev) => (
                <div key={rev.id} className="bg-white rounded-xl border border-[#E5E5EC] p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-[#6D28D9] text-[#6D28D9]" />
                      ))}
                    </div>
                    <h3 className="text-sm font-semibold text-[#0F0F14]">{rev.title}</h3>
                    <p className="text-sm text-[#525260] leading-relaxed">“{rev.comment}”</p>
                  </div>
                  <div className="pt-3 border-t border-[#F1F1F6] flex items-center justify-between text-xs text-[#525260]">
                    <span className="font-medium text-[#0F0F14]">{rev.authorName}</span>
                    <span className="inline-flex items-center gap-1 text-[#6D28D9]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {rev.isDemo ? 'Demo Review' : 'Verified Buyer'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Value Proposition & Newsletter Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white rounded-2xl border border-[#E5E5EC] p-6 sm:p-10">
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Truck className="h-5 w-5 text-[#6D28D9]" />
                <h3 className="text-sm font-semibold text-[#0F0F14]">Complimentary Shipping</h3>
                <p className="text-xs text-[#525260] leading-relaxed">
                  Free standard shipping on all orders over ${config.freeShippingThreshold}.
                </p>
              </div>
              <div className="space-y-2">
                <RotateCcw className="h-5 w-5 text-[#6D28D9]" />
                <h3 className="text-sm font-semibold text-[#0F0F14]">30-Day Returns</h3>
                <p className="text-xs text-[#525260] leading-relaxed">
                  Straightforward returns and exchanges on unworn and unopened items.
                </p>
              </div>
              <div className="space-y-2">
                <ShieldCheck className="h-5 w-5 text-[#6D28D9]" />
                <h3 className="text-sm font-semibold text-[#0F0F14]">Flexible Payments</h3>
                <p className="text-xs text-[#525260] leading-relaxed">
                  Supports Cash on Delivery, Bank Transfer, and gateway-ready checkout.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 lg:border-l lg:border-[#E5E5EC] lg:pl-8 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#0F0F14]">
                Receive seasonal releases & 15% off
              </h3>
              <p className="text-xs text-[#525260]">
                Join the dispatch list for curated drops and early access. Use code <span className="font-mono font-medium text-[#0F0F14]">NOVA15</span> at checkout.
              </p>
              <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="you@domain.com"
                  aria-label="Email address for newsletter"
                  className="flex-1 h-11 px-3.5 rounded-lg border border-[#E5E5EC] bg-[#F8F8FB] text-sm text-[#0F0F14] placeholder:text-[#717182] focus:outline-none focus:border-[#6D28D9] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={submittingNewsletter}
                  className="h-11 px-5 rounded-lg bg-[#0F0F14] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submittingNewsletter ? 'Joining...' : 'Subscribe'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
