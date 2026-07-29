'use server';

import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, ForbiddenError } from '@/lib/authorization/can';
import {
  canManageSuperAdminAccounts,
  isAssignableRole,
  isSuperAdminRole,
  ROLE_ID_BY_CODE,
  SUPER_ADMIN_MAX,
} from '@/lib/assignable-roles';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { UserProfile } from '@/lib/types';

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function requireCtx() {
  if (!isSupabaseDataMode()) {
    return { ok: false as const, error: 'Backend Supabase requis.' };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false as const, error: 'Service indisponible.' };
  const actor = await loadCurrentActor(supabase);
  if (!actor) return { ok: false as const, error: 'Session expirée.' };
  return { ok: true as const, supabase, actor };
}

function err(e: unknown): string {
  if (e instanceof ForbiddenError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Erreur inattendue.';
}

function requireAdminClient() {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error('SUPABASE_SERVICE_ROLE_KEY manquante côté serveur.');
  // Tables roles / user_roles hors typage MVP strict
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return admin as any;
}

async function countSuperAdmins(admin: ReturnType<typeof requireAdminClient>): Promise<number> {
  const { data: role } = await admin.from('roles').select('id').eq('code', 'SUPER_ADMIN').maybeSingle();
  if (!role?.id) return 0;
  const { count, error } = await admin
    .from('user_roles')
    .select('*', { count: 'exact', head: true })
    .eq('role_id', role.id);
  if (error) throw error;
  return count ?? 0;
}

async function getUserRoleCode(
  admin: ReturnType<typeof requireAdminClient>,
  userId: string
): Promise<string | null> {
  const { data } = await admin
    .from('user_roles')
    .select('roles(code)')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (data as any)?.roles?.code ?? null;
}

export async function listUsersAction(): Promise<ActionResult<UserProfile[]>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'utilisateur.lire');
    const admin = requireAdminClient();

    const { data: profiles, error } = await admin
      .from('profiles')
      .select('id, email, full_name, phone, unit_id, active, has_active_signature, signature_path')
      .order('full_name');
    if (error) throw error;

    const { data: roleRows } = await admin.from('user_roles').select('user_id, roles(code)');

    const roleByUser = new Map<string, string>();
    for (const row of roleRows ?? []) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const code = (row as any).roles?.code as string | undefined;
      if (code) roleByUser.set(String((row as { user_id: string }).user_id), code);
    }

    const users: UserProfile[] = (profiles ?? []).map(
      (p: {
        id: string;
        email: string;
        full_name: string;
        phone: string | null;
        unit_id: string | null;
        active: boolean;
        has_active_signature: boolean;
        signature_path: string | null;
      }) => ({
      id: p.id,
      email: p.email,
      fullName: p.full_name,
      phone: p.phone ?? undefined,
      unitId: p.unit_id ?? 'DFM',
      roleCode: roleByUser.get(p.id) ?? 'CHEF_UNITE',
      active: p.active,
      hasActiveSignature: p.has_active_signature,
      signatureUrl: p.signature_path ?? undefined,
      directPermissions: [],
    })
    );

    // Super Admin invisibles pour toute personne qui n’est pas Super Admin
    const visible = canManageSuperAdminAccounts(ctx.actor.roleCode)
      ? users
      : users.filter((u) => !isSuperAdminRole(u.roleCode));

    return { ok: true, data: visible };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function createUserAction(input: {
  fullName: string;
  email: string;
  phone?: string;
  title?: string;
  roleCode: string;
  unitId: string;
  temporaryPassword: string;
}): Promise<ActionResult<UserProfile>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'utilisateur.creer');

    if (isSuperAdminRole(input.roleCode)) {
      return {
        ok: false,
        error:
          'Le rôle Super Administrateur ne peut pas être créé depuis l’application. Utilisez le script DB (max 2).',
      };
    }
    if (!isAssignableRole(input.roleCode)) {
      return { ok: false, error: `Rôle non autorisé : ${input.roleCode}` };
    }
    if (!input.temporaryPassword || input.temporaryPassword.length < 8) {
      return { ok: false, error: 'Mot de passe temporaire : 8 caractères minimum.' };
    }

    const roleId = ROLE_ID_BY_CODE[input.roleCode];
    if (!roleId) return { ok: false, error: 'Rôle introuvable.' };

    const admin = requireAdminClient();
    const created = await admin.auth.admin.createUser({
      email: input.email.trim().toLowerCase(),
      password: input.temporaryPassword,
      email_confirm: true,
      user_metadata: {
        full_name: input.fullName.trim(),
        title: input.title?.trim() || null,
      },
    });
    if (created.error || !created.data.user) {
      throw new Error(created.error?.message ?? 'Création Auth échouée.');
    }

    const userId = created.data.user.id;
    const { error: profileError } = await admin.from('profiles').upsert({
      id: userId,
      email: input.email.trim().toLowerCase(),
      full_name: input.fullName.trim(),
      phone: input.phone?.trim() || null,
      unit_id: input.unitId || null,
      active: true,
      has_active_signature: false,
    });
    if (profileError) throw profileError;

    await admin.from('user_roles').delete().eq('user_id', userId);
    const { error: roleError } = await admin.from('user_roles').insert({
      user_id: userId,
      role_id: roleId,
    });
    if (roleError) throw roleError;

    return {
      ok: true,
      data: {
        id: userId,
        email: input.email.trim().toLowerCase(),
        fullName: input.fullName.trim(),
        phone: input.phone?.trim(),
        title: input.title?.trim(),
        unitId: input.unitId,
        roleCode: input.roleCode,
        active: true,
        hasActiveSignature: false,
        directPermissions: [],
      },
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function updateUserAction(input: {
  userId: string;
  fullName: string;
  phone?: string;
  title?: string;
  roleCode: string;
  unitId: string;
  active: boolean;
}): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'utilisateur.modifier');
    const admin = requireAdminClient();

    const currentRole = await getUserRoleCode(admin, input.userId);

    if (isSuperAdminRole(input.roleCode)) {
      return {
        ok: false,
        error: 'Impossible d’attribuer Super Administrateur depuis l’application.',
      };
    }

    // Un compte SUPER_ADMIN existant : seul un autre SUPER_ADMIN peut le modifier,
    // et on ne change pas son rôle via l’UI (garde rôle).
    if (isSuperAdminRole(currentRole ?? '')) {
      if (!canManageSuperAdminAccounts(ctx.actor.roleCode)) {
        return {
          ok: false,
          error: 'Les comptes Super Administrateur ne sont pas modifiables hors Super Admin.',
        };
      }
      // garder SUPER_ADMIN : ignorer roleCode demandé
      const { error: profileError } = await admin
        .from('profiles')
        .update({
          full_name: input.fullName.trim(),
          phone: input.phone?.trim() || null,
          unit_id: input.unitId || null,
          active: input.active,
        })
        .eq('id', input.userId);
      if (profileError) throw profileError;
      await admin.auth.admin.updateUserById(input.userId, {
        user_metadata: { full_name: input.fullName.trim(), title: input.title?.trim() || null },
      });
      return { ok: true, data: true };
    }

    if (!isAssignableRole(input.roleCode)) {
      return { ok: false, error: `Rôle non autorisé : ${input.roleCode}` };
    }

    const roleId = ROLE_ID_BY_CODE[input.roleCode];
    if (!roleId) return { ok: false, error: 'Rôle introuvable.' };

    const { error: profileError } = await admin
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        phone: input.phone?.trim() || null,
        unit_id: input.unitId || null,
        active: input.active,
      })
      .eq('id', input.userId);
    if (profileError) throw profileError;

    await admin.from('user_roles').delete().eq('user_id', input.userId);
    const { error: roleError } = await admin.from('user_roles').insert({
      user_id: input.userId,
      role_id: roleId,
    });
    if (roleError) throw roleError;

    await admin.auth.admin.updateUserById(input.userId, {
      user_metadata: { full_name: input.fullName.trim(), title: input.title?.trim() || null },
    });

    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function resetUserPasswordAction(input: {
  userId: string;
  newPassword: string;
}): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'utilisateur.reinitialiser_mdp');

    if (!input.newPassword || input.newPassword.length < 8) {
      return { ok: false, error: 'Nouveau mot de passe : 8 caractères minimum.' };
    }

    const admin = requireAdminClient();
    const targetRole = await getUserRoleCode(admin, input.userId);

    if (isSuperAdminRole(targetRole ?? '') && !canManageSuperAdminAccounts(ctx.actor.roleCode)) {
      return {
        ok: false,
        error: 'Les comptes Super Administrateur ne sont pas modifiables hors Super Admin.',
      };
    }

    const { error } = await admin.auth.admin.updateUserById(input.userId, {
      password: input.newPassword,
    });
    if (error) throw error;

    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function getSuperAdminQuotaAction(): Promise<
  ActionResult<{ count: number; max: number }>
> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    if (!canManageSuperAdminAccounts(ctx.actor.roleCode)) {
      return { ok: false, error: 'Réservé au Super Administrateur.' };
    }
    const admin = requireAdminClient();
    const count = await countSuperAdmins(admin);
    return { ok: true, data: { count, max: SUPER_ADMIN_MAX } };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}
