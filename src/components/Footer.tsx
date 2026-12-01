import { useStore } from '../context/StoreContext.tsx';

export function Footer() {
  const { navigate, config } = useStore();

  return (
    <footer className="bg-[#0F0F14] text-white border-t border-[#1F1F28]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => navigate({ page: 'home' })}
              className="font-display text-2xl font-bold tracking-tight text-white hover:text-[#A78BFA] transition-colors cursor-pointer"
            >
              {config.brandName}
            </button>
            <p className="text-sm text-white/70 leading-relaxed max-w-sm">
              {config.tagline}
            </p>
            <div className="text-xs text-white/60 space-y-1 pt-1">
              <p>Concierge: {config.supportEmail}</p>
              <p>Support Line: {config.supportPhone}</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-semibold text-white">Collections</h3>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => navigate({ page: 'catalog' })} className="hover:text-white transition-colors cursor-pointer">
                  All Products
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'catalog', category: 'clothing' })} className="hover:text-white transition-colors cursor-pointer">
                  Clothing
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'catalog', category: 'cosmetics' })} className="hover:text-white transition-colors cursor-pointer">
                  Cosmetics
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'catalog', category: 'accessories' })} className="hover:text-white transition-colors cursor-pointer">
                  Accessories
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'catalog', category: 'electronics' })} className="hover:text-white transition-colors cursor-pointer">
                  Electronics
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Company & Account</h3>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => navigate({ page: 'about' })} className="hover:text-white transition-colors cursor-pointer">
                  About ShopNova
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'contact' })} className="hover:text-white transition-colors cursor-pointer">
                  Contact Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'account', tab: 'orders' })} className="hover:text-white transition-colors cursor-pointer">
                  Order History
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'cart' })} className="hover:text-white transition-colors cursor-pointer">
                  Shopping Bag
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'admin' })} className="text-[#C4B5FD] hover:text-white transition-colors cursor-pointer">
                  Admin Dashboard
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-semibold text-white">Customer Policies</h3>
            <ul className="space-y-2.5 text-sm text-white/70">
              <li>
                <button type="button" onClick={() => navigate({ page: 'returns' })} className="hover:text-white transition-colors cursor-pointer">
                  Return & Refund Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'privacy' })} className="hover:text-white transition-colors cursor-pointer">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigate({ page: 'terms' })} className="hover:text-white transition-colors cursor-pointer">
                  Terms & Conditions
                </button>
              </li>
            </ul>
            <div className="pt-3 border-t border-white/10 text-xs text-white/55 leading-relaxed">
              {config.supabaseConfigured
                ? 'Connected to configured Supabase project.'
                : 'Demo Storefront Mode · Local server persistence active. Sample products, reviews, and demo orders are provided for client evaluation.'}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p>© {new Date().getFullYear()} {config.brandName}. Curated retail showcase.</p>
          <p>Free standard shipping on orders over ${config.freeShippingThreshold} · Promo code NOVA15</p>
        </div>
      </div>
    </footer>
  );
}
