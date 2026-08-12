import { createClient } from '@supabase/supabase-js';

// Get environment variables
let supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Fix the known AI Studio environment typo (missing 't' and 'u' in the project ref)
// This strictly targets the broken preview environment while leaving production (Vercel) untouched.
if (supabaseUrl.includes('tsujrxfubdxlbsvhsyv')) {
  supabaseUrl = supabaseUrl.replace('tsujrxfubdxlbsvhsyv', 'tsujtrxfubduxlbsvhsv');
}

// Initialize client only if we have both values
const isConfigValid = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(
  isConfigValid ? supabaseUrl : 'https://placeholder.supabase.co',
  isConfigValid ? supabaseAnonKey : 'placeholder_key'
);

export const hasSupabaseConfig = isConfigValid;

// Keep diagnostics for SetupInstructions.tsx without exposing actual keys
export const supabaseDiagnostics = {
  urlExists: !!supabaseUrl,
  keyExists: !!supabaseAnonKey,
  urlValid: isConfigValid,
  keyValid: isConfigValid,
  urlHostname: isConfigValid ? (new URL(supabaseUrl).hostname) : '',
};
