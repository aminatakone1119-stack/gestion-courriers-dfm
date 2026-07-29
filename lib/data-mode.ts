import { getSupabaseEnv } from '@/lib/supabase/env';

/** Mode données côté client/serveur (env publique). */
export function isSupabaseDataMode(): boolean {
  return process.env.NEXT_PUBLIC_DFM_DATA_BACKEND?.trim().toLowerCase() === 'supabase';
}

/** Vérifie que le mode supabase est réellement utilisable. */
export function assertSupabaseDataReady(): void {
  if (!isSupabaseDataMode()) return;
  if (!getSupabaseEnv().isConfigured) {
    throw new Error('Mode supabase activé mais variables Supabase manquantes.');
  }
}
