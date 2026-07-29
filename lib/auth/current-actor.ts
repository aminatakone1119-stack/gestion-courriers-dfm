import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/lib/supabase/database.types';
import type { UserPermission, UserProfile } from '@/lib/types';

type Client = SupabaseClient<Database>;

/**
 * Charge le profil métier de la session courante (serveur).
 * Retourne null si non authentifié ou profil inactif.
 */
export async function loadCurrentActor(client: Client): Promise<UserProfile | null> {
  const { data: auth, error: authError } = await client.auth.getUser();
  if (authError || !auth.user) return null;

  // Tables hors typage MVP strict (roles / permissions) — accès contrôlé
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = client as any;

  const { data: profile, error } = await db
    .from('profiles')
    .select('id, email, full_name, phone, unit_id, active, has_active_signature, signature_path')
    .eq('id', auth.user.id)
    .maybeSingle();

  if (error || !profile || profile.active === false) return null;

  const { data: roleRows } = await db
    .from('user_roles')
    .select('role_id, roles(code)')
    .eq('user_id', auth.user.id)
    .limit(1);

  const roleCode = roleRows?.[0]?.roles?.code ?? 'SECRETAIRE_COURRIER';

  const { data: directRows } = await db
    .from('user_permissions')
    .select('permission_code, effect, scope, reason, granted_by')
    .eq('user_id', auth.user.id);

  const directPermissions: UserPermission[] = (directRows ?? []).map(
    (row: {
      permission_code: string;
      effect: UserPermission['effect'];
      scope: UserPermission['scope'];
      reason?: string | null;
      granted_by?: string | null;
    }) => ({
      permissionCode: row.permission_code,
      effect: row.effect,
      scope: row.scope,
      reason: row.reason ?? undefined,
      grantedBy: row.granted_by ?? undefined,
    })
  );

  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.full_name,
    phone: profile.phone ?? undefined,
    unitId: profile.unit_id ?? 'DFM',
    roleCode,
    active: profile.active,
    hasActiveSignature: profile.has_active_signature,
    signatureUrl: profile.signature_path ?? undefined,
    directPermissions,
  };
}
