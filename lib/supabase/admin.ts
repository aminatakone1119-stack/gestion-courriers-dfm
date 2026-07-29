import { createClient } from '@supabase/supabase-js';
import { getSupabaseEnv } from './env';
import type { Database } from './database.types';

/**
 * Client service role — UNIQUEMENT côté serveur (migrations, seed admin, jobs).
 * Ne jamais exposer au navigateur.
 */
export function createSupabaseAdminClient() {
  const env = getSupabaseEnv();
  if (!env.isConfigured || !env.hasServiceRole) {
    return null;
  }

  return createClient<Database>(env.url, env.serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
