import { getSupabaseEnv } from '@/lib/supabase/env';
import type { CourierRepository, DataBackendMode } from '@/core/application/ports';
import type { WorkflowRepository } from '@/core/application/workflow-ports';
import { TransitionService } from '@/core/application/transition-service';
import { MockCourierRepository } from '@/infrastructure/repositories/mock-courier-repository';
import { SupabaseCourierRepository } from '@/infrastructure/repositories/supabase-courier-repository';
import { SupabaseWorkflowRepository } from '@/infrastructure/repositories/supabase-workflow-repository';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';

/**
 * Résout le backend données.
 * - mock par défaut (UI Antigravity / démo RoleSwitcher)
 * - supabase si NEXT_PUBLIC_DFM_DATA_BACKEND=supabase et projet configuré
 */
export function resolveDataBackendMode(): DataBackendMode {
  const forced = process.env.NEXT_PUBLIC_DFM_DATA_BACKEND?.trim().toLowerCase();
  if (forced === 'supabase') {
    if (!getSupabaseEnv().isConfigured) {
      throw new Error('DFM_DATA_BACKEND=supabase mais Supabase n’est pas configuré.');
    }
    return 'supabase';
  }
  return 'mock';
}

export function createCourierRepository(
  supabaseClient?: SupabaseClient<Database> | null
): CourierRepository {
  const mode = resolveDataBackendMode();
  if (mode === 'supabase') {
    if (!supabaseClient) {
      throw new Error('Client Supabase requis pour le mode supabase.');
    }
    return new SupabaseCourierRepository(supabaseClient);
  }
  return new MockCourierRepository();
}

export function createWorkflowRepository(
  supabaseClient: SupabaseClient<Database>
): WorkflowRepository {
  return new SupabaseWorkflowRepository(supabaseClient);
}

export function createTransitionService(
  supabaseClient: SupabaseClient<Database>
): TransitionService {
  return new TransitionService(
    createWorkflowRepository(supabaseClient),
    createCourierRepository(supabaseClient)
  );
}
