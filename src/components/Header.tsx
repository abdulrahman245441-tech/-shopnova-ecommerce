import React, { useMemo, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { getDiscountedPrice, useStore } from '../context/StoreContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';

export function Header() {
  const {
    route,
    navigate,
    config,
    products,
    cartCount,
    wishlistIds,
    customer,
    setIsCartOpen,
  } = useStore();

  const [showPromo, setShowPromo] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [searchQuery, products]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    navigate({ page: 'catalog', query: searchQuery.trim() || undefined });
  };

  const navLinks: Array<{ label: string; active: boolean; onClick: () => void }> = [
    {
      label: 'Shop All',
      active: route.page === 'catalog' && !route.category,
      onClick: () => {
        setMobileMenuOpen(false);
        navigate({ page: 'catalog' });
      },
    },
    {
      label: 'Clothing',
      active: route.page === 'catalog' && route.category === 'clothing',
      onClick: () => {
        setMobileMenuOpen(false);
        navigate({ page: 'catalog', category: 'clothing' });
      },
    },
    {
      label: 'Cosmetics',
      active: route.page === 'catalog' && route.category === 'cosmetics',
      onClick: () => {
        setMobileMenuOpen(false);
        navigate({ page: 'catalog', category: 'cosmetics' });
      },
    },
    {
      label: 'Accessories',
      active: route.page === 'catalog' && route.category === 'accessories',
      onClick: () => {
        setMobileMenuOpen(false);
        navigate({ page: 'catalog', category: 'accessories' });
      },
    },
    {
      label: 'Electronics',
      active: route.page === 'catalog' && route.category === 'electronics',
      onClick: () => {
        setMobileMenuOpen(false);
        navigate({ page: 'catalog', category: 'electronics' });
      },
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#E5E5EC]">
      {showPromo && (
        <div className="bg-[#0F0F14] text-white text-xs px-4 py-1.5 flex items-center justify-between gap-4">
          <div className="w-4 shrink-0 hidden sm:block" />
          <p className="text-center truncate font-medium tracking-wide text-white/90">
            {config.announcementText}
          </p>
          <button
            type="button"
            onClick={() => setShowPromo(false)}
            aria-label="Dismiss announcement"
            className="text-white/70 hover:text-white p-0.5 transition-colors shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 -ml-2 text-[#0F0F14] hover:text-[#6D28D9] transition-colors"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'home' })}
            className="font-display text-xl font-bold tracking-tight text-[#0F0F14] hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {config.brandName}
          </button>
        </div>

        {/* Zone 2: Single-line Navigation Links */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary navigation">
          {navLinks.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={link.onClick}
              className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                link.active
                  ? 'border-[#6D28D9] text-[#0F0F14]'
                  : 'border-transparent text-[#525260] hover:text-[#0F0F14] hover:border-[#D4D4DF]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Storefront Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search products"
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#0F0F14] hover:bg-[#F5F3FF] hover:text-[#6D28D9] transition-colors cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => navigate({ page: 'account', tab: 'profile' })}
            aria-label={customer ? `Account (${customer.fullName})` : 'Sign in'}
            className="h-10 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-[#0F0F14] hover:bg-[#F5F3FF] hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="h-[18px] w-[18px]" />
            <span className="hidden md:inline max-w-[100px] truncate">
              {customer ? customer.fullName.split(' ')[0] : 'Account'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate({ page: 'account', tab: 'wishlist' })}
            aria-label={`Wishlist (${wishlistIds.length} items)`}
            className="relative h-10 w-10 inline-flex items-center justify-center rounded-lg text-[#0F0F14] hover:bg-[#F5F3FF] hover:text-[#6D28D9] transition-colors cursor-pointer"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistIds.length > 0 && (
              <span className="absolute top-1.5 right-1.5 h-4 min-w-4 px-1 rounded-full bg-[#6D28D9] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Shopping bag (${cartCount} items)`}
            className="h-10 px-3 inline-flex items-center gap-2 rounded-lg bg-[#0F0F14] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="tabular-nums">{cartCount}</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar with Instant Suggestions */}
      {searchOpen && (
        <div className="border-t border-[#E5E5EC] bg-white px-4 sm:px-6 lg:px-8 py-4">
          <div className="mx-auto max-w-3xl relative">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-[#525260] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search coats, vitamin C serum, titanium watch, ANC headphones..."
                  className="w-full h-11 pl-10 pr-4 rounded-lg border border-[#E5E5EC] bg-[#F8F8FB] text-sm text-[#0F0F14] placeholder:text-[#717182] focus:outline-none focus:border-[#6D28D9] focus:bg-white transition-colors"
                />
              </div>
              <button
                type="submit"
                className="h-11 px-5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="h-11 w-11 inline-flex items-center justify-center rounded-lg border border-[#E5E5EC] text-[#525260] hover:text-[#0F0F14] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="mt-2 rounded-xl border border-[#E5E5EC] bg-white shadow-lg divide-y divide-[#F0F0F5] overflow-hidden">
                {suggestions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate({ page: 'product', slug: item.slug });
                    }}
                    className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-[#F8F8FB] transition-colors cursor-pointer"
                  >
                    <ProductVisual
                      imageUrl={item.images[0]}
                      visualType={item.visualType}
                      alt={item.name}
                      accentHex={item.colors[0]?.hex}
                      className="h-11 w-11 rounded-md shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#0F0F14] truncate">{item.name}</p>
                      <p className="text-xs text-[#525260]">
                        {item.brand} · {item.categoryName}
                      </p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-[#0F0F14]">
                      ${getDiscountedPrice(item).toFixed(2)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5E5EC] bg-white px-4 py-4 space-y-1">
          {navLinks.map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={link.onClick}
              className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                link.active ? 'bg-[#F5F3FF] text-[#6D28D9]' : 'text-[#0F0F14] hover:bg-[#F8F8FB]'
              }`}
            >
              {link.label}
            </button>
          ))}
          <div className="pt-2 mt-2 border-t border-[#E5E5EC] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate({ page: 'about' });
              }}
              className="px-3 py-2 rounded-lg text-left text-sm text-[#525260] hover:bg-[#F8F8FB]"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate({ page: 'contact' });
              }}
              className="px-3 py-2 rounded-lg text-left text-sm text-[#525260] hover:bg-[#F8F8FB]"
            >
              Contact Us
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                navigate({ page: 'admin' });
              }}
              className="px-3 py-2 rounded-lg text-left text-sm text-[#6D28D9] font-medium hover:bg-[#F5F3FF]"
            >
              Admin Console
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
