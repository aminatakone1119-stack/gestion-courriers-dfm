'use server';

import { can } from '@/lib/authorization/can';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SupabaseCourierTrackingRepository } from '@/infrastructure/repositories/supabase-courier-tracking-repository';
import type { CourierTrackingFilters, CourierTrackingResponse } from '@/lib/courier-tracking';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export async function getCourierTrackingAction(filters: CourierTrackingFilters = {}): Promise<Result<CourierTrackingResponse>> {
  if (!isSupabaseDataMode()) return { ok: false, error: 'MODE_MOCK' };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: 'Service indisponible.' };
  const actor = await loadCurrentActor(supabase);
  if (!actor) return { ok: false, error: 'Session expirée.' };
  if (!['DIRECTRICE', 'DFM_ADJOINTE', 'SECRETAIRE_COURRIER'].includes(actor.roleCode)) {
    return { ok: false, error: 'Ce module est réservé à la Direction et au Secrétariat.' };
  }
  if (!can(actor, 'courrier.entrant.lire') && !can(actor, 'courrier.sortant.lire') && !can(actor, 'courrier.examiner')) {
    return { ok: false, error: 'Permission refusée.' };
  }
  try {
    const data = await new SupabaseCourierTrackingRepository(supabase).getTracking(filters);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Chargement du suivi impossible.' };
  }
}
