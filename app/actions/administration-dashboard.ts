'use server';

import { loadCurrentActor } from '@/lib/auth/current-actor';
import { can } from '@/lib/authorization/can';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AdminDashboardData = {
  activeUsers: number;
  roles: number;
  activeUnits: number;
};

export async function getAdminDashboardAction(): Promise<{ ok: true; data: AdminDashboardData } | { ok: false; error: string }> {
  try {
    const session = await createSupabaseServerClient();
    if (!session) return { ok: false, error: 'Service indisponible.' };
    const actor = await loadCurrentActor(session);
    if (!actor || !can(actor, 'utilisateur.lire')) return { ok: false, error: 'Accès refusé.' };
    const admin = createSupabaseAdminClient() as any;
    if (!admin) return { ok: false, error: 'Service d’administration indisponible.' };

    const [users, roles, units] = await Promise.all([
      admin.from('profiles').select('*', { count: 'exact', head: true }).eq('active', true),
      admin.from('roles').select('*', { count: 'exact', head: true }).eq('active', true),
      admin.from('organizational_units').select('id, active'),
    ]);
    const firstError = [users, roles, units].find((result) => result.error)?.error;
    if (firstError) throw firstError;

    const unitRows = units.data ?? [];
    return { ok: true, data: {
      activeUsers: users.count ?? 0,
      roles: roles.count ?? 0,
      activeUnits: unitRows.filter((unit: any) => unit.active).length,
    } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'Chargement impossible.' };
  }
}
