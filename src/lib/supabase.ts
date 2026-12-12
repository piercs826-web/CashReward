import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export function getSupabaseConfigError(): string | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return 'The game is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the deployment environment.';
  }
  return null;
}

let client: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  const configError = getSupabaseConfigError();
  if (configError) throw new Error(configError);

  client ??= createClient(supabaseUrl, supabaseAnonKey);
  return client;
}
