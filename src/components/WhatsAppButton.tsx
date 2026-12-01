import { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function WhatsAppButton() {
  const { config } = useStore();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('Hi ShopNova Concierge, I have a question about an item.');

  const waUrl = `https://wa.me/${config.whatsappNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {open && (
        <div className="w-80 rounded-2xl border border-[#E5E5EC] bg-white shadow-xl overflow-hidden">
          <div className="bg-[#0F0F14] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">{config.brandName} Concierge</p>
              <p className="text-[11px] text-white/70">WhatsApp support · Demo contact channel</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp concierge"
              className="text-white/70 hover:text-white p-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="p-4 space-y-3">
            <label className="block text-xs font-medium text-[#525260]" htmlFor="wa-message">
              Message
            </label>
            <textarea
              id="wa-message"
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-lg border border-[#E5E5EC] bg-[#F8F8FB] p-2.5 text-xs text-[#0F0F14] focus:outline-none focus:border-[#6D28D9]"
            />
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-10 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Continue to WhatsApp</span>
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Chat on WhatsApp"
        className="h-12 w-12 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
      >
        <MessageCircle className="h-5 w-5" />
      </button>
    </div>
  );
}
