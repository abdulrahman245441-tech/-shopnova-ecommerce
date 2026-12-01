import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { CartDrawer } from './components/CartDrawer.tsx';
import { QuickViewModal } from './components/QuickViewModal.tsx';
import { WhatsAppButton } from './components/WhatsAppButton.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AboutPage, ContactPage, PolicyPage } from './pages/StaticPages.tsx';

function ToastStack() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col gap-2 max-w-sm" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-xl border px-4 py-3 shadow-lg bg-white flex items-start gap-2.5 text-xs font-medium ${
            t.type === 'error'
              ? 'border-red-200 text-red-800'
              : t.type === 'success'
                ? 'border-[#DDD6FE] text-[#0F0F14]'
                : 'border-[#E5E5EC] text-[#0F0F14]'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
          ) : t.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-[#6D28D9] shrink-0 mt-0.5" />
          ) : (
            <Info className="h-4 w-4 text-[#6D28D9] shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-relaxed">{t.text}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss notification"
            className="text-[#717182] hover:text-[#0F0F14] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

function StoreShell() {
  const { route, storeError, refreshStorefront } = useStore();

  const renderPage = () => {
    switch (route.page) {
      case 'home':
        return <HomePage />;
      case 'catalog':
        return <CatalogPage />;
      case 'product':
        return <ProductDetailPage slug={route.slug} />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'account':
        return <AccountPage />;
      case 'admin':
        return <AdminDashboardPage />;
      case 'about':
        return <AboutPage />;
      case 'contact':
        return <ContactPage />;
      case 'privacy':
        return <PolicyPage type="privacy" />;
      case 'terms':
        return <PolicyPage type="terms" />;
      case 'returns':
        return <PolicyPage type="returns" />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#0F0F14]">
      <Header />

      {storeError && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-3 text-xs text-red-800 flex items-center justify-center gap-3">
          <span>{storeError}</span>
          <button
            type="button"
            onClick={() => void refreshStorefront()}
            className="underline font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      <main className="flex-1">{renderPage()}</main>

      <Footer />
      <CartDrawer />
      <QuickViewModal />
      <WhatsAppButton />
      <ToastStack />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <StoreShell />
    </StoreProvider>
  );
}
