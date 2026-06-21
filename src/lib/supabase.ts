import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    'Missing Supabase credentials. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
  );
}

// Create untyped client for simpler usage during development
// Types are enforced at the application level via the database.ts types
export const supabase = createClient(
  supabaseUrl || '',
  supabaseAnonKey || '',
  {
    auth: {
      detectSessionInUrl: true,   // Process magic link tokens from URL
      persistSession: true,       // Keep session in localStorage
      autoRefreshToken: true,     // Auto-refresh expired tokens
      flowType: 'implicit',        // Implicit flow — works across browsers for magic links
      storage: window.localStorage, // Explicit — survives refresh and tab close
    },
  }
);
