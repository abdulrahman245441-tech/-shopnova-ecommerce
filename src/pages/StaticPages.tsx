import React, { useState } from 'react';
import { Mail, MapPin, Phone } from 'lucide-react';
import { ATELIER_IMAGE } from '../data/seedCatalog.ts';
import { useStore } from '../context/StoreContext.tsx';

export function AboutPage() {
  const { config, navigate } = useStore();
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">About {config.brandName}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0F0F14] [text-wrap:balance]">
          Built to unify thoughtful apparel, clean skincare, accessories, and everyday technology.
        </h1>
        <p className="text-base text-[#525260] leading-relaxed max-w-3xl">
          {config.brandName} is a modern multi-category retail demonstration storefront engineered for rapid brand customization. Every catalog item, category, coupon rule, and policy section can be tailored in minutes for clothing boutiques, beauty labels, accessory houses, or consumer electronics brands.
        </p>
      </div>

      <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-[#E5E5EC] bg-[#F5F5F7]">
        <img
          src={ATELIER_IMAGE}
          alt="ShopNova design studio and retail showroom"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        <div className="rounded-xl border border-[#E5E5EC] p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Curated Standards</h2>
          <p className="text-sm text-[#525260] leading-relaxed">
            Each demonstration collection highlights material transparency, clean silhouettes, and clear pricing.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E5EC] p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Ready for Production</h2>
          <p className="text-sm text-[#525260] leading-relaxed">
            Includes Supabase PostgreSQL schema definitions and a local server persistence mode for instant client previews.
          </p>
        </div>
        <div className="rounded-xl border border-[#E5E5EC] p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-[#0F0F14]">Direct Support</h2>
          <p className="text-sm text-[#525260] leading-relaxed">
            Integrated order tracking, customer accounts, and WhatsApp concierge make customer care effortless.
          </p>
        </div>
      </div>

      <div>
        <button
          type="button"
          onClick={() => navigate({ page: 'catalog' })}
          className="h-11 px-6 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold cursor-pointer"
        >
          Explore the Collection
        </button>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { config, notify } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) {
        notify('error', data.error || 'Could not send message.');
      } else {
        notify('success', data.message || 'Inquiry recorded.');
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      }
    } catch {
      notify('error', 'Failed to send inquiry.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div className="lg:col-span-5 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6D28D9]">Contact Us</p>
          <h1 className="font-display text-3xl font-bold text-[#0F0F14] mt-1">Client Concierge</h1>
          <p className="text-sm text-[#525260] mt-2 leading-relaxed">
            Questions about sizing, skincare ingredients, wholesale inquiries, or customizing this storefront? Reach out below.
          </p>
        </div>

        <div className="space-y-4 text-sm text-[#0F0F14]">
          <div className="flex items-center gap-3">
            <Mail className="h-4 w-4 text-[#6D28D9]" />
            <span>{config.supportEmail}</span>
          </div>
          <div className="flex items-center gap-3">
            <Phone className="h-4 w-4 text-[#6D28D9]" />
            <span>{config.supportPhone}</span>
          </div>
          <div className="flex items-center gap-3">
            <MapPin className="h-4 w-4 text-[#6D28D9]" />
            <span>410 Townsend Street, San Francisco, CA</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="lg:col-span-7 rounded-2xl border border-[#E5E5EC] bg-white p-6 sm:p-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#525260] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525260] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#525260] mb-1">Subject</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="w-full h-11 px-3.5 rounded-lg border border-[#E5E5EC] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-[#525260] mb-1">Message</label>
          <textarea
            rows={5}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full p-3.5 rounded-lg border border-[#E5E5EC] text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={sending}
          className="h-11 px-6 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-sm font-semibold cursor-pointer"
        >
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export function PolicyPage({ type }: { type: 'privacy' | 'terms' | 'returns' }) {
  const { config } = useStore();
  const content = {
    privacy: {
      title: 'Privacy Policy',
      updated: 'Updated December 2026',
      sections: [
        {
          heading: 'Information We Collect',
          body: `${config.brandName} collects only the contact, shipping, and account details necessary to process demonstration orders and maintain your saved addresses and wishlist.`,
        },
        {
          heading: 'Local Demo Storage & Security',
          body: 'In Demo Local Server mode, shopping bag items remain in your browser storage for convenience while account passwords are salted and hashed on the server using scrypt.',
        },
        {
          heading: 'Your Rights',
          body: `You may update your profile or remove saved addresses at any time from your Account settings or by contacting ${config.supportEmail}.`,
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      updated: 'Updated December 2026',
      sections: [
        {
          heading: 'Demonstration Storefront Notice',
          body: `${config.brandName} operates as a client-ready e-commerce demonstration template. Sample products, reviews, and payment gateway placeholders do not process real financial transactions until live provider keys are configured.`,
        },
        {
          heading: 'Pricing & Availability',
          body: 'All product prices, promotional coupons, and stock counts are validated server-side at checkout.',
        },
        {
          heading: 'Intellectual Property',
          body: 'All storefront branding, layouts, and product assets may be customized for your commercial deployment.',
        },
      ],
    },
    returns: {
      title: 'Return & Refund Policy',
      updated: 'Updated December 2026',
      sections: [
        {
          heading: '30-Day Return Window',
          body: 'Unworn garments with tags attached, unopened cosmetics with intact seals, and electronics in original packaging may be returned within 30 days of delivery.',
        },
        {
          heading: 'Refund Processing',
          body: 'Approved returns are inspected within 2 business days and refunded to the original payment method or issued as store credit.',
        },
        {
          heading: 'Initiating a Return',
          body: `Reference your order number (e.g., SN-1041) when contacting ${config.supportEmail} or via our WhatsApp Concierge.`,
        },
      ],
    },
  }[type];

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="pb-6 border-b border-[#E5E5EC]">
        <p className="text-xs font-medium text-[#6D28D9]">{content.updated}</p>
        <h1 className="font-display text-3xl font-bold text-[#0F0F14] mt-1">{content.title}</h1>
      </div>
      <div className="space-y-6">
        {content.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-lg font-semibold text-[#0F0F14]">{sec.heading}</h2>
            <p className="text-sm text-[#525260] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
