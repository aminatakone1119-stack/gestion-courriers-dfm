'use server';

import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  clampDocumentLayout,
  DEFAULT_DOCUMENT_CONTENT,
  DEFAULT_DOCUMENT_LAYOUT,
  type DocumentCustomization,
  type DocumentLayout,
  type DocumentTemplate,
  type DocumentTemplateContent,
  type PrintableDocument,
} from '@/lib/document-editor/types';

type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const safeText = (value: unknown, max = 5000) => String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max);
const CONTENT_KEYS = new Set<keyof DocumentTemplateContent>([
  'ministry','secretariat','direction','republic','motto','place','signerTitle','salutation','closing','ampliations','bodyState',
  'letterLabel','toLabel','subjectLabel','ampliationsLabel','numberOverride','courierTypeOverride','dateOverride','recipientOverride','subjectOverride','signatureDataUrl',
]);

function mapTemplate(row: any): DocumentTemplate {
  return {
    id: row.id, code: row.code, name: row.name, documentType: row.document_type,
    version: row.version, content: { ...DEFAULT_DOCUMENT_CONTENT, ...(row.content ?? {}) },
    layout: { ...DEFAULT_DOCUMENT_LAYOUT, ...(row.layout ?? {}) }, isDefault: row.is_default,
    isActive: row.is_active, updatedAt: row.updated_at,
  };
}

function mapCustomization(row: any): DocumentCustomization {
  return {
    id: row.id, courierId: row.courier_id, templateId: row.template_id,
    templateVersion: row.template_version, contentOverrides: row.content_overrides ?? {},
    layoutOverrides: row.layout_overrides ?? {}, updatedAt: row.updated_at,
  };
}

async function context() {
  if (!isSupabaseDataMode()) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error('Service indisponible.');
  const actor = await loadCurrentActor(supabase);
  if (!actor) throw new Error('Session expirée.');
  return { supabase: supabase as any, actor };
}

export async function loadPrintableDocumentAction(courierId: string): Promise<Result<PrintableDocument>> {
  try {
    const ctx = await context();
    if (!ctx) return { ok: false, error: 'MODE_MOCK' };
    assertCan(ctx.actor, 'document.imprimer');
    const { data: courier } = await ctx.supabase.from('couriers').select('id,direction').eq('id', courierId).maybeSingle();
    if (!courier || courier.direction !== 'SORTANT') throw new Error('Courrier sortant introuvable.');
    const { data: customization } = await ctx.supabase.from('document_customizations').select('*').eq('courier_id', courierId).maybeSingle();
    let templateRow = null;
    if (customization?.template_id) {
      const response = await ctx.supabase.from('document_templates').select('*').eq('id', customization.template_id).maybeSingle();
      templateRow = response.data;
    }
    if (!templateRow) {
      const response = await ctx.supabase.from('document_templates').select('*').eq('document_type', 'COURRIER_SORTANT').eq('is_default', true).eq('is_active', true).maybeSingle();
      templateRow = response.data;
    }
    if (!templateRow) throw new Error('Modèle d’impression indisponible.');
    const template = mapTemplate(templateRow);
    const custom = customization ? mapCustomization(customization) : null;
    return { ok: true, data: {
      template, customization: custom,
      content: { ...template.content, ...(custom?.contentOverrides ?? {}) },
      layout: { ...template.layout, ...(custom?.layoutOverrides ?? {}) },
    }};
  } catch (error) { return { ok: false, error: error instanceof Error ? error.message : 'Chargement impossible.' }; }
}

export async function saveDocumentCustomizationAction(input: {
  courierId: string; templateId: string; templateVersion: number;
  contentOverrides: Partial<DocumentTemplateContent>; layoutOverrides: Partial<DocumentLayout>;
}): Promise<Result<DocumentCustomization>> {
  try {
    const ctx = await context();
    if (!ctx) return { ok: false, error: 'MODE_MOCK' };
    assertCan(ctx.actor, 'document.personnaliser');
    const content = Object.fromEntries(Object.entries(input.contentOverrides)
      .filter(([key]) => CONTENT_KEYS.has(key as keyof DocumentTemplateContent))
      .map(([key, value]) => {
        if (key === 'signatureDataUrl') {
          const image = safeText(value, 750000);
          if (image && !/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(image)) throw new Error('Format de signature non autorisé.');
          return [key, image];
        }
        return [key, key === 'bodyState' ? safeText(value, 150000) : safeText(value)];
      }));
    const layout = clampDocumentLayout(input.layoutOverrides);
    const payload = { courier_id: input.courierId, template_id: input.templateId, template_version: input.templateVersion, content_overrides: content, layout_overrides: layout, updated_by: ctx.actor.id };
    const { data, error } = await ctx.supabase.from('document_customizations').upsert(payload, { onConflict: 'courier_id' }).select('*').single();
    if (error) throw error;
    await ctx.supabase.from('audit_logs').insert({ actor_id: ctx.actor.id, actor_name: ctx.actor.fullName, actor_role: ctx.actor.roleCode, action: 'DOCUMENT_CUSTOMIZATION_SAVED', resource_type: 'Courier', resource_id: input.courierId, details: `Personnalisation enregistrée avec le modèle ${input.templateId} v${input.templateVersion}` });
    return { ok: true, data: mapCustomization(data) };
  } catch (error) { return { ok: false, error: error instanceof Error ? error.message : 'Sauvegarde impossible.' }; }
}

export async function resetDocumentCustomizationAction(courierId: string): Promise<Result<null>> {
  try {
    const ctx = await context(); if (!ctx) return { ok: false, error: 'MODE_MOCK' };
    assertCan(ctx.actor, 'document.personnaliser');
    const { error } = await ctx.supabase.from('document_customizations').delete().eq('courier_id', courierId); if (error) throw error;
    await ctx.supabase.from('audit_logs').insert({ actor_id: ctx.actor.id, actor_name: ctx.actor.fullName, actor_role: ctx.actor.roleCode, action: 'DOCUMENT_CUSTOMIZATION_RESET', resource_type: 'Courier', resource_id: courierId, details: 'Retour au modèle sélectionné' });
    return { ok: true, data: null };
  } catch (error) { return { ok: false, error: error instanceof Error ? error.message : 'Réinitialisation impossible.' }; }
}

export async function logDocumentPrintAction(courierId: string): Promise<void> {
  try {
    const ctx = await context(); if (!ctx) return;
    assertCan(ctx.actor, 'document.imprimer');
    await ctx.supabase.from('audit_logs').insert({ actor_id: ctx.actor.id, actor_name: ctx.actor.fullName, actor_role: ctx.actor.roleCode, action: 'DOCUMENT_PRINTED', resource_type: 'Courier', resource_id: courierId, details: 'Impression ou export PDF demandé' });
  } catch { /* Une trace d’audit ne doit pas bloquer l’impression. */ }
}
