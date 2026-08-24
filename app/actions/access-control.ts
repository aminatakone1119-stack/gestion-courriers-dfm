'use server';

import { loadCurrentActor } from '@/lib/auth/current-actor';
import { ADMIN_SECURITY_PERMISSION_ALLOWLIST, assertCan, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { Permission, ScopeType } from '@/lib/types';

export type AccessRole = {
  id: string;
  code: string;
  label: string;
  description?: string;
  active: boolean;
  permissions: string[];
};

export type AccessControlData = { roles: AccessRole[]; permissions: Permission[] };
type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function context() {
  if (!isSupabaseDataMode()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const actor = await loadCurrentActor(supabase);
  return actor ? { actor } : null;
}

function failure(error: unknown): string {
  if (error instanceof ForbiddenError || error instanceof Error) return error.message;
  return 'Erreur inattendue.';
}

export async function listAccessControlAction(): Promise<Result<AccessControlData>> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: 'Session ou backend Supabase indisponible.' };
  try {
    assertCan(ctx.actor, 'role.lire');
    const admin = createSupabaseAdminClient() as any;
    if (!admin) throw new Error('Service d’administration indisponible.');
    const [{ data: roles, error: roleError }, { data: permissions, error: permissionError }, { data: links, error: linkError }] =
      await Promise.all([
        admin.from('roles').select('id, code, label, description, active').order('label'),
        admin.from('permissions').select('code, domain, action, description').order('domain').order('code'),
        admin.from('role_permissions').select('role_id, permission_code'),
      ]);
    if (roleError) throw roleError;
    if (permissionError) throw permissionError;
    if (linkError) throw linkError;

    const visibleRoles = (roles ?? []).filter(
      (role: { code: string }) => role.code !== 'SUPER_ADMIN' || ctx.actor.roleCode === 'SUPER_ADMIN'
    );
    return {
      ok: true,
      data: {
        roles: visibleRoles.map((role: any) => ({
          ...role,
          description: role.description ?? undefined,
          permissions: (links ?? [])
            .filter((link: any) => link.role_id === role.id)
            .map((link: any) => link.permission_code),
        })),
        permissions: permissions ?? [],
      },
    };
  } catch (error) {
    return { ok: false, error: failure(error) };
  }
}

export async function updateRolePermissionsAction(input: {
  roleId: string;
  permissionCodes: string[];
  scope?: ScopeType;
}): Promise<Result<true>> {
  const ctx = await context();
  if (!ctx) return { ok: false, error: 'Session ou backend Supabase indisponible.' };
  try {
    assertCan(ctx.actor, 'role.gerer');
    assertCan(ctx.actor, 'permission.attribuer');
    const admin = createSupabaseAdminClient() as any;
    if (!admin) throw new Error('Service d’administration indisponible.');
    const { data: role, error: roleError } = await admin
      .from('roles').select('id, code').eq('id', input.roleId).maybeSingle();
    if (roleError) throw roleError;
    if (!role) throw new Error('Rôle introuvable.');
    if (role.code === 'SUPER_ADMIN') throw new Error('Le rôle Super Administrateur est immuable.');

    const uniqueCodes = [...new Set(input.permissionCodes)];
    if (role.code === 'ADMIN_SECURITE') {
      const allowed = new Set<string>(ADMIN_SECURITY_PERMISSION_ALLOWLIST);
      if (uniqueCodes.some((code) => !allowed.has(code))) {
        throw new Error('Un Administrateur ne peut recevoir que des droits administratifs.');
      }
    }
    const { data: known, error: permissionError } = await admin
      .from('permissions').select('code').in('code', uniqueCodes.length ? uniqueCodes : ['__none__']);
    if (permissionError) throw permissionError;
    if ((known ?? []).length !== uniqueCodes.length) throw new Error('Une permission sélectionnée est inconnue.');

    const { error: deleteError } = await admin.from('role_permissions').delete().eq('role_id', role.id);
    if (deleteError) throw deleteError;
    if (uniqueCodes.length) {
      const { error: insertError } = await admin.from('role_permissions').insert(
        uniqueCodes.map((permissionCode) => ({
          role_id: role.id,
          permission_code: permissionCode,
          default_scope: input.scope ?? 'ORGANIZATION',
        }))
      );
      if (insertError) throw insertError;
    }
    return { ok: true, data: true };
  } catch (error) {
    return { ok: false, error: failure(error) };
  }
}
