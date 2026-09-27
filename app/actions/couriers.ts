'use server';

import { createCourierRepository } from '@/infrastructure/repositories/factory';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, can, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { validateFileUpload } from '@/lib/validators';
import { canViewIncomingCourier, filterIncomingCouriersForActor } from '@/lib/courier-visibility';
import type {
  Courier,
  CourierListFilters,
  CourierListItem,
  PaginatedResult,
  PriorityLevel,
  UserProfile,
} from '@/lib/types';
import type { SupabaseCourierRepository } from '@/infrastructure/repositories/supabase-courier-repository';

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

type ActorContext =
  | {
      ok: true;
      supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
      actor: UserProfile;
    }
  | { ok: false; error: string };

async function requireSupabaseActor(): Promise<ActorContext> {
  if (!isSupabaseDataMode()) {
    return { ok: false, error: 'Backend données non configuré en mode Supabase.' };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, error: 'Service indisponible.' };
  }
  const actor = await loadCurrentActor(supabase);
  if (!actor) {
    return { ok: false, error: 'Session expirée. Veuillez vous reconnecter.' };
  }
  return { ok: true, supabase, actor };
}

export async function listIncomingCouriersAction(): Promise<ActionResult<Courier[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.entrant.lire');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.listIncomingCouriers();
    return { ok: true, data: filterIncomingCouriersForActor(ctx.actor, data) };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function getCourierByIdAction(id: string): Promise<ActionResult<Courier | null>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    if (
      !can(ctx.actor, 'courrier.entrant.lire') &&
      !can(ctx.actor, 'courrier.sortant.lire') &&
      !can(ctx.actor, 'courrier.examiner')
    ) {
      assertCan(ctx.actor, 'courrier.entrant.lire');
    }
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.getCourierById(id);
    if (data?.direction === 'ENTRANT' && !canViewIncomingCourier(ctx.actor, data)) {
      return { ok: false, error: 'Ce courrier ne vous est pas adressé.' };
    }
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listCourierTypesAction(): Promise<ActionResult<string[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.listCourierTypeNames();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function peekNextInternalNumberAction(): Promise<ActionResult<string>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.entrant.creer');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.peekNextInternalNumber();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function findDuplicateCourierAction(input: {
  sender: string;
  externalReference?: string;
  subject?: string;
}): Promise<ActionResult<Courier | null>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const data = await repo.findPotentialDuplicate(
      input.sender,
      input.externalReference,
      input.subject
    );
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function registerIncomingCourierAction(
  formData: FormData
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.entrant.creer');

    const sender = String(formData.get('sender') ?? '').trim();
    const subject = String(formData.get('subject') ?? '').trim();
    const externalReference = String(formData.get('externalReference') ?? '').trim();
    const receptionDate = String(formData.get('receptionDate') ?? '').trim();
    const documentDate = String(formData.get('documentDate') ?? '').trim();
    const courierType = String(formData.get('courierType') ?? '').trim();
    const priority = String(formData.get('priority') ?? 'NORMALE') as PriorityLevel;
    const confidentiality = String(formData.get('confidentiality') ?? 'PUBLIC') as
      | 'PUBLIC'
      | 'RESTREINT'
      | 'CONFIDENTIEL';
    const confirmedDuplicate = String(formData.get('confirmedDuplicate') ?? '') === '1';

    if (!sender || !subject || !receptionDate || !documentDate || !courierType) {
      return { ok: false, error: 'Champs obligatoires manquants.' };
    }

    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const duplicate = await repo.findPotentialDuplicate(sender, externalReference, subject);
    if (duplicate && !confirmedDuplicate) {
      return {
        ok: false,
        error: `Doublon potentiel détecté (${duplicate.internalNumber}). Confirmez pour poursuivre.`,
      };
    }

    const file = formData.get('file');

    const created = await repo.registerIncoming(ctx.actor, {
      sender,
      externalReference: externalReference || undefined,
      receptionDate,
      documentDate,
      subject,
      courierType,
      priority,
      confidentiality,
    });

    if (file instanceof File && file.size > 0) {
      const validation = validateFileUpload(file);
      if (!validation.isValid) {
        return { ok: false, error: validation.message ?? 'Fichier invalide.' };
      }

      const safeName = file.name.replace(/[^\w.\-()\s]/g, '_');
      const storagePath = `${ctx.actor.id}/${created.id}/${Date.now()}_${safeName}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadError } = await ctx.supabase.storage
        .from('incoming-documents')
        .upload(storagePath, buffer, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) {
        return {
          ok: false,
          error: `Courrier enregistré (${created.internalNumber}) mais échec upload: ${uploadError.message}`,
        };
      }

      const withDoc = await repo.attachDocument(ctx.actor, created.id, {
        title: file.name,
        category: 'ORIGINAL',
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        storagePath,
      });
      return { ok: true, data: withDoc };
    }

    const fallbackName = String(formData.get('fileName') ?? '').trim();
    if (fallbackName) {
      const withDoc = await repo.attachDocument(ctx.actor, created.id, {
        title: fallbackName,
        category: 'ORIGINAL',
        fileName: fallbackName,
        fileSize: 0,
        mimeType: 'application/pdf',
        storagePath: `pending/${created.id}/${fallbackName}`,
      });
      return { ok: true, data: withDoc };
    }

    return { ok: true, data: created };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function submitCourierToReviewAction(
  courierId: string
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.submitToReview(ctx.actor, courierId);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listIncomingCourierItemsAction(
  filters: Omit<CourierListFilters, 'direction'> = {}
): Promise<ActionResult<PaginatedResult<CourierListItem>>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'courrier.entrant.lire');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    return {
      ok: true,
      data: await repo.listCourierItems(ctx.actor, { ...filters, direction: 'ENTRANT' }),
    };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function updateIncomingCourierAction(
  courierId: string,
  input: {
    sender: string;
    externalReference?: string;
    receptionDate: string;
    documentDate: string;
    subject: string;
    courierType: string;
    priority: PriorityLevel;
    confidentiality: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
  }
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'courrier.entrant.modifier_brouillon');
    const repo = createCourierRepository(ctx.supabase);
    const existing = await repo.getCourierById(courierId);
    if (!existing || existing.direction !== 'ENTRANT') return { ok: false, error: 'Courrier introuvable.' };
    if (!['ENREGISTRE', 'REJETE'].includes(existing.status) || existing.registeredBy !== ctx.actor.id) {
      return { ok: false, error: 'Seul un courrier enregistré ou retourné par la directrice peut être modifié.' };
    }
    const { error } = await (ctx.supabase as any).from('couriers').update({
      sender: input.sender.trim(), external_reference: input.externalReference?.trim() || null,
      reception_date: input.receptionDate, document_date: input.documentDate,
      subject: input.subject.trim(), courier_type: input.courierType,
      priority: input.priority, confidentiality: input.confidentiality, updated_at: new Date().toISOString(),
    }).eq('id', courierId);
    if (error) throw error;
    const updated = await repo.getCourierById(courierId);
    return updated ? { ok: true, data: updated } : { ok: false, error: 'Courrier introuvable après modification.' };
  } catch (e) { return { ok: false, error: toErrorMessage(e) }; }
}

export async function deleteIncomingCourierAction(courierId: string): Promise<ActionResult<true>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'courrier.entrant.modifier_brouillon');
    const repo = createCourierRepository(ctx.supabase);
    const courier = await repo.getCourierById(courierId);
    if (!courier || courier.direction !== 'ENTRANT') return { ok: false, error: 'Courrier introuvable.' };
    if (!['ENREGISTRE', 'REJETE'].includes(courier.status) || courier.registeredBy !== ctx.actor.id) {
      return { ok: false, error: 'Seuls vos courriers enregistrés ou rejetés peuvent être supprimés.' };
    }
    const { error } = await (ctx.supabase as any).from('couriers').delete().eq('id', courierId);
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) { return { ok: false, error: toErrorMessage(e) }; }
}

export async function takeAssignmentInChargeAction(assignmentId: string): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const db = ctx.supabase as any;
    const { data: assignment, error: assignmentError } = await db
      .from('assignments')
      .select('courier_id, unit_id, assigned_user_id, status')
      .eq('id', assignmentId)
      .maybeSingle();
    if (assignmentError || !assignment) return { ok: false, error: 'Affectation introuvable.' };
    const canTakeInCharge =
      assignment.unit_id === ctx.actor.unitId ||
      assignment.assigned_user_id === ctx.actor.id ||
      ctx.actor.roleCode === 'DIRECTRICE' ||
      ctx.actor.roleCode === 'SUPER_ADMIN' ||
      (ctx.actor.roleCode === 'SECRETAIRE_COURRIER' && assignment.unit_id === 'SECRETARIAT_PARTICULIER');
    if (!canTakeInCharge) {
      return { ok: false, error: 'Cette affectation ne vous est pas attribuée.' };
    }
    if (!['ASSIGNEE', 'RECUE'].includes(assignment.status)) return { ok: false, error: 'Cette affectation est déjà prise en charge.' };
    const now = new Date().toISOString();
    const { error: updateAssignmentError } = await db.from('assignments').update({ status: 'EN_COURS', acknowledged_at: now, acknowledged_by: ctx.actor.id }).eq('id', assignmentId);
    if (updateAssignmentError) throw updateAssignmentError;
    // Ces consignes sont satisfaites par la réception elle-même et ne doivent
    // pas imposer un second clic à l'unité.
    const { error: automaticActionsError } = await db
      .from('assignment_instruction_actions')
      .update({ status: 'EXECUTEE', result: 'Exécutée automatiquement lors de la prise en charge.', completed_at: now, completed_by: ctx.actor.id })
      .eq('assignment_id', assignmentId)
      .in('instruction_code', ['POUR_INFORMATION', 'URGENT', 'POUR_ATTRIBUTION'])
      .neq('status', 'EXECUTEE');
    if (automaticActionsError) throw automaticActionsError;
    const { error: updateCourierError } = await db.from('couriers').update({ status: 'EN_TRAITEMENT', current_step: 'Prise en charge par l’unité' }).eq('id', assignment.courier_id);
    if (updateCourierError) throw updateCourierError;
    const courier = await createCourierRepository(ctx.supabase).getCourierById(assignment.courier_id);
    return courier ? { ok: true, data: courier } : { ok: false, error: 'Courrier introuvable.' };
  } catch (e) { return { ok: false, error: toErrorMessage(e) }; }
}

export async function completeInstructionAction(
  assignmentId: string,
  instructionActionId: string,
  result?: string
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const db = ctx.supabase as any;
    const { data: assignment } = await db.from('assignments').select('courier_id, unit_id, assigned_user_id, status').eq('id', assignmentId).maybeSingle();
    if (!assignment) return { ok: false, error: 'Affectation introuvable.' };
    const authorized = assignment.unit_id === ctx.actor.unitId || assignment.assigned_user_id === ctx.actor.id || ['DIRECTRICE', 'SUPER_ADMIN'].includes(ctx.actor.roleCode) || (ctx.actor.roleCode === 'SECRETAIRE_COURRIER' && assignment.unit_id === 'SECRETARIAT_PARTICULIER');
    if (!authorized) return { ok: false, error: 'Cette affectation ne vous est pas attribuée.' };
    if (!['RECUE', 'EN_COURS'].includes(assignment.status)) return { ok: false, error: 'Prenez d’abord cette affectation en charge.' };

    const { data: action } = await db.from('assignment_instruction_actions').select('requires_report, status').eq('id', instructionActionId).eq('assignment_id', assignmentId).maybeSingle();
    if (!action) return { ok: false, error: 'Consigne introuvable.' };
    const { error } = await db.from('assignment_instruction_actions').update({ status: 'EXECUTEE', result: result?.trim() || 'Consigne confirmée comme exécutée.', completed_at: new Date().toISOString(), completed_by: ctx.actor.id }).eq('id', instructionActionId).eq('assignment_id', assignmentId);
    if (error) throw error;
    const courier = await createCourierRepository(ctx.supabase).getCourierById(assignment.courier_id);
    return courier ? { ok: true, data: courier } : { ok: false, error: 'Courrier introuvable.' };
  } catch (e) { return { ok: false, error: toErrorMessage(e) }; }
}

export async function listCouriersToReviewAction(): Promise<ActionResult<Courier[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.examiner');
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    const all = await repo.listIncomingCouriers();
    return {
      ok: true,
      data: filterIncomingCouriersForActor(ctx.actor, all).filter((c) => c.status === 'A_EXAMINER'),
    };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listOutgoingCouriersAction(): Promise<ActionResult<Courier[]>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    if (!can(ctx.actor, 'courrier.sortant.lire') && !can(ctx.actor, 'signature.appliquer')) {
      assertCan(ctx.actor, 'courrier.sortant.lire');
    }
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.listOutgoingCouriers();
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function registerOutgoingCourierAction(input: {
  recipientExternal: string;
  subject: string;
  documentDate?: string;
  courierType: string;
  description?: string;
  linkedCourierId?: string;
  fileName?: string;
}): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.registerOutgoing(ctx.actor, input);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function updateOutgoingCourierAction(
  courierId: string,
  input: {
  recipientExternal?: string;
  subject?: string;
  documentDate?: string;
  description?: string;
    linkedCourierId?: string | null;
  }
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.updateOutgoing(ctx.actor, courierId, input);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function dispatchOutgoingCourierAction(
  courierId: string
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const data = await repo.dispatchOutgoing(ctx.actor, courierId);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function listOutgoingCourierItemsAction(
  filters: Omit<CourierListFilters, 'direction'> = {}
): Promise<ActionResult<PaginatedResult<CourierListItem>>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    if (!can(ctx.actor, 'courrier.sortant.lire') && !can(ctx.actor, 'signature.appliquer')) {
      assertCan(ctx.actor, 'courrier.sortant.lire');
    }
    const repo = createCourierRepository(ctx.supabase) as SupabaseCourierRepository;
    return {
      ok: true,
      data: await repo.listCourierItems(ctx.actor, { ...filters, direction: 'SORTANT' }),
    };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function signOutgoingCourierAction(
  courierId: string,
  destination: 'SECRETARIAT' | 'UNITES',
  unitIds: string[] = []
): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'signature.appliquer');
    if (ctx.actor.roleCode !== 'DIRECTRICE') return { ok: false, error: 'Seule la directrice peut signer ce courrier.' };
    if (destination === 'UNITES' && unitIds.length === 0) return { ok: false, error: 'Sélectionnez au moins une unité destinataire.' };

    const db = ctx.supabase as any;
    const repo = createCourierRepository(ctx.supabase);
    const courier = await repo.getCourierById(courierId);
    if (!courier || courier.direction !== 'SORTANT') return { ok: false, error: 'Courrier sortant introuvable.' };
    if (courier.status !== 'EN_ATTENTE_SIGNATURE') return { ok: false, error: 'Ce courrier n’est pas en attente de signature.' };

    const now = new Date().toISOString();
    const { data: decision, error: decisionError } = await db.from('decisions').insert({
      courier_id: courierId,
      reviewed_by: ctx.actor.id,
      reviewer_role: ctx.actor.roleCode,
      decision_type: 'VISER_SIGNER',
      priority: courier.priority,
    }).select('id').single();
    if (decisionError) throw decisionError;

    const original = courier.documents[0];
    if (original) {
      const { error: documentError } = await db.from('courier_documents').insert({
        courier_id: courierId,
        title: `Signé — ${original.title}`,
        category: 'VERSION_SIGNEE',
        file_name: `SIGNE_${original.fileName}`,
        file_size: original.fileSize,
        mime_type: original.mimeType,
        storage_path: original.fileUrl,
        version: original.version + 1,
        signed_by: ctx.actor.id,
        signed_at: now,
        uploaded_by: ctx.actor.id,
      });
      if (documentError) throw documentError;
    }

    if (destination === 'UNITES') {
      const { error: assignmentsError } = await db.from('assignments').insert(
        unitIds.map((unitId, index) => ({
          courier_id: courierId,
          decision_id: decision.id,
          unit_id: unitId,
          is_main_recipient: index === 0,
          status: 'ASSIGNEE',
        }))
      );
      if (assignmentsError) throw assignmentsError;
    }

    const { error: updateError } = await db.from('couriers').update({
      status: destination === 'SECRETARIAT' ? 'PRET_EXPEDITION' : 'TRANSMIS_UNITES',
      current_step: destination === 'SECRETARIAT'
        ? 'Signé par la Directrice — à expédier par le Secrétariat'
        : 'Signé par la Directrice — transmis aux unités',
    }).eq('id', courierId);
    if (updateError) throw updateError;

    const updated = await repo.getCourierById(courierId);
    if (!updated) return { ok: false, error: 'Courrier introuvable après signature.' };
    return { ok: true, data: updated };
  } catch (e) {
    return { ok: false, error: toErrorMessage(e) };
  }
}

export async function rejectOutgoingCourierAction(courierId: string, reason: string): Promise<ActionResult<Courier>> {
  const ctx = await requireSupabaseActor();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'courrier.decider');
    if (!reason.trim()) return { ok: false, error: 'Un motif de rejet est obligatoire.' };
    const db = ctx.supabase as any;
    const repo = createCourierRepository(ctx.supabase);
    const courier = await repo.getCourierById(courierId);
    if (!courier || courier.direction !== 'SORTANT') return { ok: false, error: 'Courrier sortant introuvable.' };
    if (courier.status !== 'EN_ATTENTE_SIGNATURE') return { ok: false, error: 'Seul un courrier en attente de signature peut être rejeté.' };
    const { error: decisionError } = await db.from('decisions').insert({ courier_id: courierId, reviewed_by: ctx.actor.id, reviewer_role: ctx.actor.roleCode, decision_type: 'REJETE', priority: courier.priority, rejection_reason: reason.trim() });
    if (decisionError) throw decisionError;
    const { error } = await db.from('couriers').update({ status: 'RETOUR_SECRETARIAT', current_step: `Retour au Secrétariat — motif : ${reason.trim()}` }).eq('id', courierId);
    if (error) throw error;
    const updated = await repo.getCourierById(courierId);
    return updated ? { ok: true, data: updated } : { ok: false, error: 'Courrier introuvable après rejet.' };
  } catch (e) { return { ok: false, error: toErrorMessage(e) }; }
}

function toErrorMessage(e: unknown): string {
  if (e instanceof ForbiddenError) return e.message;
  if (e instanceof Error) return e.message;
  if (typeof e === 'string' && e.trim()) return e;
  if (e && typeof e === 'object' && 'message' in e) {
    const message = (e as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return 'Une erreur inattendue est survenue.';
}
