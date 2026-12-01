// Optional Supabase Adapter Configuration
// When VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are configured in .env,
// ShopNova detects live Supabase mode. Otherwise it runs cleanly in Demo Local Server Mode.

export const supabaseConfig = {
  url: import.meta.env.VITE_SUPABASE_URL || '',
  anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY || '',
  get isConfigured(): boolean {
    return Boolean(this.url && this.anonKey);
  },
};
