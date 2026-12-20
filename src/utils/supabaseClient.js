import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const hasValidConfig =
  typeof url === 'string' &&
  url.startsWith('https://') &&
  url.includes('.supabase.co') &&
  typeof anonKey === 'string' &&
  anonKey.length > 20;

export const supabase = hasValidConfig
  ? createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const isSupabaseConfigured = hasValidConfig;
