import { createBrowserClient } from '@supabase/ssr';
import { getSupabaseEnv } from './env';
import type { Database } from './database.types';

let browserClient: ReturnType<typeof createBrowserClient<Database>> | null = null;

/** Client navigateur (Client Components). Singleton. */
export function createSupabaseBrowserClient() {
  const env = getSupabaseEnv();
  if (!env.isConfigured) return null;

  if (!browserClient) {
    browserClient = createBrowserClient<Database>(env.url, env.anonKey);
  }
  return browserClient;
}

/** @deprecated Préférer createSupabaseBrowserClient() */
export const isSupabaseConfigured = getSupabaseEnv().isConfigured;

/** @deprecated Préférer createSupabaseBrowserClient() */
export const supabase = createSupabaseBrowserClient();
