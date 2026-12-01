import { useEffect, useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, Star, X } from 'lucide-react';
import { getDiscountedPrice, useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';

type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'newest' | 'rating';

export function CatalogPage() {
  const { route, navigate, categories, products, loadingStore } = useStore();

  const initialCategory = route.page === 'catalog' ? route.category || 'all' : 'all';
  const initialQuery = route.page === 'catalog' ? route.query || '' : '';
  const initialFilter = route.page === 'catalog' ? route.filter : undefined;

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(1000);
  const [onlyDeals, setOnlyDeals] = useState<boolean>(initialFilter === 'offers');
  const [collectionFilter, setCollectionFilter] = useState<'all' | 'trending' | 'bestsellers' | 'new' | 'offers'>(
    initialFilter || 'all'
  );
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  // Sync URL route changes
  useEffect(() => {
    if (route.page === 'catalog') {
      setSelectedCategory(route.category || 'all');
      setSearchQuery(route.query || '');
      setCollectionFilter(route.filter || 'all');
      setOnlyDeals(route.filter === 'offers');
      setVisibleCount(12);
    }
  }, [route]);

  const allBrands = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) set.add(p.brand);
    return Array.from(set).sort();
  }, [products]);

  const ceilingPrice = useMemo(() => {
    const max = products.reduce((m, p) => Math.max(m, p.price), 900);
    return Math.ceil(max / 50) * 50;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categorySlug !== selectedCategory) return false;
      if (collectionFilter === 'trending' && !p.isTrending) return false;
      if (collectionFilter === 'bestsellers' && !p.isBestSeller) return false;
      if (collectionFilter === 'new' && !p.isNewArrival) return false;
      if ((collectionFilter === 'offers' || onlyDeals) && p.discountPercent <= 0) return false;

      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (p.rating < minRating) return false;
      const finalPrice = getDiscountedPrice(p);
      if (finalPrice > maxPrice) return false;

      if (q) {
        const hay = `${p.name} ${p.brand} ${p.categoryName} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => getDiscountedPrice(a) - getDiscountedPrice(b));
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => getDiscountedPrice(b) - getDiscountedPrice(a));
    } else if (sortBy === 'newest') {
      sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating);
    } else {
      sorted.sort((a, b) => b.reviewCount - a.reviewCount);
    }
    return sorted;
  }, [
    products,
    selectedCategory,
    collectionFilter,
    onlyDeals,
    selectedBrands,
    minRating,
    maxPrice,
    searchQuery,
    sortBy,
  ]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const resetFilters = () => {
    setSelectedCategory('all');
    setSearchQuery('');
    setSelectedBrands([]);
    setMinRating(0);
    setMaxPrice(ceilingPrice);
    setOnlyDeals(false);
    setCollectionFilter('all');
    setSortBy('popular');
    setVisibleCount(12);
    navigate({ page: 'catalog' });
  };

  const renderFilterControls = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525260] mb-3">
          Department
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setVisibleCount(12);
            }}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#F5F3FF] text-[#6D28D9] font-semibold'
                : 'text-[#0F0F14] hover:bg-[#F8F8FB]'
            }`}
          >
            All Departments ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.categorySlug === cat.slug).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.slug);
                  setVisibleCount(12);
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between transition-colors cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'bg-[#F5F3FF] text-[#6D28D9] font-semibold'
                    : 'text-[#0F0F14] hover:bg-[#F8F8FB]'
                }`}
              >
                <span>{cat.name}</span>
                <span className="text-xs tabular-nums text-[#717182]">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E5E5EC]">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525260]">
            Max Price
          </h3>
          <span className="text-xs font-mono font-semibold tabular-nums text-[#0F0F14]">
            ${maxPrice}
          </span>
        </div>
        <input
          type="range"
          min={30}
          max={ceilingPrice}
          step={10}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Maximum price filter"
          className="w-full accent-[#6D28D9] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#717182] tabular-nums mt-1">
          <span>$30</span>
          <span>${ceilingPrice}</span>
        </div>
      </div>

      <div className="pt-5 border-t border-[#E5E5EC]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525260] mb-3">
          Brands
        </h3>
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {allBrands.map((brand) => (
            <label key={brand} className="flex items-center gap-2.5 text-sm text-[#0F0F14] cursor-pointer">
              <input
                type="checkbox"
                checked={selectedBrands.includes(brand)}
                onChange={() => toggleBrand(brand)}
                className="h-4 w-4 rounded border-[#D4D4DF] accent-[#6D28D9]"
              />
              <span>{brand}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E5E5EC]">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#525260] mb-3">
          Minimum Rating
        </h3>
        <div className="space-y-1.5">
          {[0, 4, 4.5, 4.8].map((rating) => (
            <button
              key={rating}
              type="button"
              onClick={() => setMinRating(rating)}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                minRating === rating
                  ? 'bg-[#F5F3FF] text-[#6D28D9]'
                  : 'text-[#525260] hover:bg-[#F8F8FB]'
              }`}
            >
              <Star className="h-3.5 w-3.5 fill-[#6D28D9] text-[#6D28D9]" />
              <span>{rating === 0 ? 'All ratings' : `${rating}+ stars & up`}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="pt-5 border-t border-[#E5E5EC]">
        <label className="flex items-center gap-2.5 text-sm font-medium text-[#0F0F14] cursor-pointer">
          <input
            type="checkbox"
            checked={onlyDeals}
            onChange={(e) => setOnlyDeals(e.target.checked)}
            className="h-4 w-4 rounded border-[#D4D4DF] accent-[#6D28D9]"
          />
          <span>Discounted offers only</span>
        </label>
      </div>

      <button
        type="button"
        onClick={resetFilters}
        className="w-full h-10 rounded-lg border border-[#E5E5EC] hover:border-[#6D28D9] text-xs font-semibold text-[#0F0F14] transition-colors cursor-pointer"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      {/* Header & Search */}
      <div className="pb-8 border-b border-[#E5E5EC] flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium text-[#6D28D9] uppercase tracking-wider">ShopNova Catalog</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F0F14] mt-1">
            {selectedCategory === 'all'
              ? 'All Curated Products'
              : categories.find((c) => c.slug === selectedCategory)?.name || 'Catalog'}
          </h1>
          <p className="text-sm text-[#525260] mt-1 tabular-nums">
            Showing {visibleProducts.length} of {filteredProducts.length} matching products
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative min-w-[240px] sm:w-72">
            <Search className="h-4 w-4 text-[#717182] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by product or brand..."
              aria-label="Filter catalog"
              className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E5EC] bg-[#F8F8FB] text-sm text-[#0F0F14] focus:outline-none focus:border-[#6D28D9] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden h-11 px-4 rounded-lg border border-[#E5E5EC] bg-white text-sm font-medium text-[#0F0F14] inline-flex items-center gap-2 cursor-pointer"
            >
              <Filter className="h-4 w-4" />
              <span>Filters</span>
            </button>

            <div className="relative flex items-center">
              <SlidersHorizontal className="h-4 w-4 text-[#525260] absolute left-3 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="h-11 pl-9 pr-4 rounded-lg border border-[#E5E5EC] bg-white text-sm font-medium text-[#0F0F14] focus:outline-none focus:border-[#6D28D9] cursor-pointer"
              >
                <option value="popular">Sort: Popularity</option>
                <option value="newest">Sort: Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Customer Rating</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Collection Filter Bar */}
      <div className="py-4 flex items-center gap-2 overflow-x-auto">
        {(
          [
            { id: 'all', label: 'All Items' },
            { id: 'trending', label: 'Trending' },
            { id: 'bestsellers', label: 'Best Sellers' },
            { id: 'new', label: 'New Arrivals' },
            { id: 'offers', label: 'Discount Offers' },
          ] as const
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setCollectionFilter(f.id);
              setOnlyDeals(f.id === 'offers');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              collectionFilter === f.id
                ? 'bg-[#0F0F14] border-[#0F0F14] text-white'
                : 'bg-white border-[#E5E5EC] text-[#525260] hover:text-[#0F0F14]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-xl border border-[#E5E5EC] bg-white p-5">
            {renderFilterControls()}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {loadingStore ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="rounded-xl border border-[#E5E5EC] p-4 space-y-3 animate-pulse">
                  <div className="aspect-[4/3] bg-[#F2F2F6] rounded-lg" />
                  <div className="h-3 w-1/2 bg-[#F2F2F6] rounded" />
                  <div className="h-4 w-3/4 bg-[#F2F2F6] rounded" />
                </div>
              ))}
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E5EC] bg-[#FAFAFC] p-12 text-center space-y-4">
              <p className="font-display text-xl font-semibold text-[#0F0F14]">
                No products match your current filters
              </p>
              <p className="text-sm text-[#525260] max-w-md mx-auto">
                Try clearing your search keywords, raising the maximum price range, or exploring another department.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 12)}
                    className="h-11 px-6 rounded-lg border border-[#E5E5EC] bg-white hover:border-[#6D28D9] text-sm font-medium text-[#0F0F14] transition-colors cursor-pointer"
                  >
                    Load More Products ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-[#0F0F14]/45" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 w-full max-w-xs bg-white h-full overflow-y-auto p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E5E5EC]">
              <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="p-1 text-[#525260]"
                aria-label="Close filters"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderFilterControls()}
          </div>
        </div>
      )}
    </div>
  );
}
