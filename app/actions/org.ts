'use server';

import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { OrganizationalUnit } from '@/lib/types';

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

export type StoredPreferences = { theme: string; accent: string; density: string; fontSize: string; language: string; dateFormat: string; courierView: string; notifications: Record<string, boolean> };

export async function getMyPreferencesAction(): Promise<ActionResult<StoredPreferences | null>> {
  const ctx = await requireCtx(); if (!ctx.ok) return { ok: false, error: ctx.error };
  try { const { data, error } = await (ctx.supabase as any).from('user_preferences').select('*').eq('user_id', ctx.actor.id).maybeSingle(); if (error) throw error; return { ok: true, data: data ? { theme:data.theme, accent:data.accent_color, density:data.density, fontSize:data.font_size, language:data.language, dateFormat:data.date_format, courierView:data.courier_view, notifications:data.notification_preferences ?? {} } : null }; } catch(e) { return { ok:false,error:err(e) }; }
}

export async function saveMyPreferencesAction(input: StoredPreferences): Promise<ActionResult<true>> {
  const ctx = await requireCtx(); if (!ctx.ok) return { ok:false,error:ctx.error };
  try { const { error } = await (ctx.supabase as any).from('user_preferences').upsert({ user_id:ctx.actor.id, theme:input.theme, accent_color:input.accent, density:input.density, font_size:input.fontSize, language:input.language, date_format:input.dateFormat, courier_view:input.courierView, notification_preferences:input.notifications, updated_at:new Date().toISOString() }); if(error)throw error; return {ok:true,data:true}; } catch(e){return {ok:false,error:err(e)};}
}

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

export async function listOrganizationalUnitsAction(): Promise<
  ActionResult<OrganizationalUnit[]>
> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { data, error } = await (ctx.supabase as any)
      .from('organizational_units')
      .select('*')
      .eq('active', true)
      .order('display_order');
    if (error) throw error;
    return {
      ok: true,
      data: (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        code: String(r.code),
        name: String(r.name),
        type: r.type as OrganizationalUnit['type'],
        parentId: r.parent_id ? String(r.parent_id) : undefined,
        headUserId: r.head_user_id ? String(r.head_user_id) : undefined,
        active: Boolean(r.active),
      })),
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function updateMyProfileAction(input: {
  fullName: string;
  phone?: string;
  unitId?: string;
  hasActiveSignature: boolean;
}): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { error } = await (ctx.supabase as any)
      .from('profiles')
      .update({
        full_name: input.fullName.trim(),
        phone: input.phone?.trim() || null,
        unit_id: input.unitId || null,
        has_active_signature: input.hasActiveSignature,
      })
      .eq('id', ctx.actor.id);
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function uploadMySignatureAction(
  formData: FormData
): Promise<ActionResult<{ path: string; signedUrl: string }>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'signature.gerer_propre');
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, error: 'Fichier signature manquant.' };
    }
    const { isAllowedSignatureType } = await import('@/lib/upload-constraints');
    if (!isAllowedSignatureType(file.type, file.name)) {
      return { ok: false, error: 'Formats acceptés : PNG, JPG, WEBP, SVG.' };
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const path = `${ctx.actor.id}/signature.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: upErr } = await ctx.supabase.storage.from('signatures').upload(path, buffer, {
      contentType: file.type || 'image/png',
      upsert: true,
    });
    if (upErr) throw upErr;

     
    const { error: profErr } = await (ctx.supabase as any)
      .from('profiles')
      .update({
        signature_path: path,
        has_active_signature: true,
      })
      .eq('id', ctx.actor.id);
    if (profErr) throw profErr;

    const { data: signed } = await ctx.supabase.storage
      .from('signatures')
      .createSignedUrl(path, 60 * 60 * 24);

    return {
      ok: true,
      data: { path, signedUrl: signed?.signedUrl ?? '' },
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function getMySignatureUrlAction(): Promise<ActionResult<string | null>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { data: profile } = await (ctx.supabase as any)
      .from('profiles')
      .select('signature_path')
      .eq('id', ctx.actor.id)
      .maybeSingle();
    if (!profile?.signature_path) return { ok: true, data: null };
    const { data } = await ctx.supabase.storage
      .from('signatures')
      .createSignedUrl(profile.signature_path, 60 * 60 * 24);
    return { ok: true, data: data?.signedUrl ?? null };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function getSignatureUrlForUserAction(userId: string): Promise<ActionResult<string | null>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const { data: profile, error } = await (ctx.supabase as any).from('profiles').select('signature_path, has_active_signature').eq('id', userId).maybeSingle();
    if (error) throw error;
    if (!profile?.has_active_signature || !profile.signature_path) return { ok: true, data: null };
    const { data } = await ctx.supabase.storage.from('signatures').createSignedUrl(profile.signature_path, 3600);
    return { ok: true, data: data?.signedUrl ?? null };
  } catch (e) { return { ok: false, error: err(e) }; }
}
