'use server';

import {
  createCourierRepository,
  createTransitionService,
  createWorkflowRepository,
} from '@/infrastructure/repositories/factory';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, can, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { validateFileUpload } from '@/lib/validators';
import type { RecordDecisionInput } from '@/core/application/ports';
import type {
  AvailableTransition,
  TransitionPayload,
  WorkflowStep,
  WorkflowTemplate,
  WorkflowTransition,
} from '@/core/application/workflow-ports';
import type { Courier, UserProfile } from '@/lib/types';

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

async function notifySecretariesOfDirectorDecision(
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>,
  courier: Courier,
  decision: RecordDecisionInput
): Promise<void> {
  if (decision.decisionType !== 'APPROUVE' && decision.decisionType !== 'REJETE') return;

  // Tables non incluses dans le typage MVP strict.
   
  const db = supabase as any;
  const { data: secretaries, error: secretaryError } = await db
    .from('user_roles')
    .select('user_id')
    .eq('role_id', 'role-secretaire');
  if (secretaryError) throw secretaryError;

  const approved = decision.decisionType === 'APPROUVE';
  const title = approved ? 'Courrier approuvé par la Directrice' : 'Courrier rejeté par la Directrice';
  const message = approved
    ? `${courier.internalNumber} a été approuvé par la Directrice.`
    : `${courier.internalNumber} a été rejeté par la Directrice.${decision.rejectionReason ? ` Motif : ${decision.rejectionReason}` : ''}`;

  const recipients = [...new Set((secretaries ?? []).map((row: { user_id: string }) => row.user_id))];
  if (recipients.length === 0) return;

  const { error: notificationError } = await db.from('app_notifications').insert(
    recipients.map((userId) => ({
      user_id: userId,
      title,
      message,
      tone: approved ? 'success' : 'warning',
      href: '/courriers-entrants',
    }))
  );
  if (notificationError) throw notificationError;
}

export async function listAvailableTransitionsAction(
  courierId: string
): Promise<ActionResult<AvailableTransition[]>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const service = createTransitionService(ctx.supabase);
    const data = await service.listAvailable(courierId, ctx.actor);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function applyWorkflowTransitionAction(
  courierId: string,
  actionCode: string,
  payload?: TransitionPayload
): Promise<ActionResult<Courier>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const service = createTransitionService(ctx.supabase);
    await service.applyUnitAction(ctx.actor, courierId, actionCode, payload ?? {});
    const courier = await createCourierRepository(ctx.supabase).getCourierById(courierId);
    if (!courier) return { ok: false, error: 'Courrier introuvable' };
    return { ok: true, data: courier };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function recordDirectorDecisionAction(
  courierId: string,
  data: RecordDecisionInput
): Promise<ActionResult<Courier>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const repo = createCourierRepository(ctx.supabase);
    const courier = await repo.recordDecision(ctx.actor, courierId, data);
    // Une notification ne doit jamais annuler une décision déjà enregistrée.
    try {
      await notifySecretariesOfDirectorDecision(ctx.supabase, courier, data);
    } catch (notificationError) {
      console.error('Notification de décision non envoyée', notificationError);
    }
    return { ok: true, data: courier };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function completeAssignmentWithAttachmentAction(
  courierId: string,
  assignmentId: string,
  notes: string,
  attachment?: File | null
): Promise<ActionResult<Courier>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    // L'autorisation est d'abord liée à l'affectation elle-même. Cela permet
    // à tout acteur qui a légitimement pu la prendre en charge de la terminer,
    // même si son rôle ne porte pas la permission globale traitement.terminer.
    const db = ctx.supabase as any;
    const { data: assignment, error: assignmentError } = await db
      .from('assignments')
      .select('courier_id, unit_id, assigned_user_id, status')
      .eq('id', assignmentId)
      .maybeSingle();
    if (assignmentError || !assignment || assignment.courier_id !== courierId) {
      return { ok: false, error: 'Affectation introuvable.' };
    }

    const canCompleteAssignment =
      assignment.unit_id === ctx.actor.unitId ||
      assignment.assigned_user_id === ctx.actor.id ||
      ctx.actor.roleCode === 'DIRECTRICE' ||
      ctx.actor.roleCode === 'SUPER_ADMIN' ||
      (ctx.actor.roleCode === 'SECRETAIRE_COURRIER' && assignment.unit_id === 'SECRETARIAT_PARTICULIER');
    if (!canCompleteAssignment) {
      return { ok: false, error: 'Cette affectation ne vous est pas attribuée.' };
    }
    if (!['RECUE', 'EN_COURS'].includes(assignment.status)) {
      return { ok: false, error: 'Cette affectation doit d’abord être prise en charge.' };
    }
    const { data: pendingActions, error: pendingActionsError } = await db
      .from('assignment_instruction_actions')
      .select('id')
      .eq('assignment_id', assignmentId)
      .neq('status', 'EXECUTEE')
      .limit(1);
    if (pendingActionsError) throw pendingActionsError;
    if ((pendingActions ?? []).length > 0) {
      const { error: completeActionsError } = await db
        .from('assignment_instruction_actions')
        .update({
          status: 'EXECUTEE',
          result: 'Consigne confirmée lors de la clôture du traitement.',
          completed_at: new Date().toISOString(),
          completed_by: ctx.actor.id,
        })
        .eq('assignment_id', assignmentId)
        .neq('status', 'EXECUTEE');
      if (completeActionsError) throw completeActionsError;
    }

    const actorForTransition = can(ctx.actor, 'traitement.terminer')
      ? ctx.actor
      : {
          ...ctx.actor,
          directPermissions: [
            ...ctx.actor.directPermissions,
            {
              permissionCode: 'traitement.terminer',
              effect: 'ALLOW' as const,
              scope: 'ASSIGNED' as const,
              reason: 'Autorisation limitée à l’affectation attribuée',
            },
          ],
        };

    let attachmentPayload: Pick<TransitionPayload, 'attachmentName' | 'attachmentPath' | 'attachmentSize' | 'attachmentMimeType'> = {};

    if (attachment && attachment.size > 0) {
      const validation = validateFileUpload(attachment);
      if (!validation.isValid) return { ok: false, error: validation.message ?? 'Fichier invalide.' };

      const safeName = attachment.name.replace(/[^\w.\-()\s]/g, '_');
      const storagePath = `${ctx.actor.id}/${courierId}/${Date.now()}_${safeName}`;
      const { error: uploadError } = await ctx.supabase.storage
        .from('proofs')
        .upload(storagePath, Buffer.from(await attachment.arrayBuffer()), {
          contentType: attachment.type || 'application/octet-stream',
          upsert: false,
        });
      if (uploadError) throw uploadError;

      attachmentPayload = {
        attachmentName: attachment.name,
        attachmentPath: storagePath,
        attachmentSize: attachment.size,
        attachmentMimeType: attachment.type || 'application/octet-stream',
      };
    }

    const service = createTransitionService(ctx.supabase);
    try {
      await service.applyUnitAction(actorForTransition, courierId, 'TERMINER_TRAITEMENT', {
        assignmentId,
        notes,
        ...attachmentPayload,
      });
    } catch (transitionError) {
      const message = transitionError instanceof Error ? transitionError.message : '';
      const isLegacyWorkflowError = [
        'Transition TERMINER_TRAITEMENT non disponible',
        'Template workflow introuvable',
        'Aucun workflow générique publié',
        'Workflow archivé',
      ].some((knownError) => message.includes(knownError));
      if (!isLegacyWorkflowError) throw transitionError;

      // Compatibilité avec les affectations dont le statut a été avancé
      // sans synchroniser l'ancienne instance globale de workflow, ou dont
      // le template historique a été supprimé/archivé.
      const now = new Date().toISOString();
      const { error: completionError } = await db.from('assignments').update({
        status: 'TERMINEE',
        completed_at: now,
        notes: notes?.trim() || null,
      }).eq('id', assignmentId);
      if (completionError) throw completionError;

      if (attachmentPayload.attachmentName) {
        const { error: documentError } = await db.from('courier_documents').insert({
          courier_id: courierId,
          title: attachmentPayload.attachmentName,
          category: 'PREUVE',
          file_name: attachmentPayload.attachmentName,
          file_size: attachmentPayload.attachmentSize ?? 0,
          mime_type: attachmentPayload.attachmentMimeType ?? 'application/octet-stream',
          storage_path: attachmentPayload.attachmentPath,
          uploaded_by: ctx.actor.id,
        });
        if (documentError) throw documentError;
      }

      const { data: remainingAssignments, error: remainingError } = await db
        .from('assignments')
        .select('id')
        .eq('courier_id', courierId)
        .not('status', 'in', '(TERMINEE,REJETEE_ERREUR)')
        .limit(1);
      if (remainingError) throw remainingError;

      const allAssignmentsCompleted = (remainingAssignments ?? []).length === 0;
      const { error: courierError } = await db.from('couriers').update({
        status: allAssignmentsCompleted ? 'ARCHIVE' : 'EN_TRAITEMENT',
        current_step: allAssignmentsCompleted
          ? 'Archivé automatiquement après la fin des traitements'
          : 'Autres affectations en cours de traitement',
        closed_at: allAssignmentsCompleted ? now : null,
      }).eq('id', courierId);
      if (courierError) throw courierError;

      await db.from('audit_logs').insert({
        actor_id: ctx.actor.id,
        actor_name: ctx.actor.fullName,
        actor_role: ctx.actor.roleCode,
        action: 'ASSIGNMENT_COMPLETED',
        resource_type: 'Assignment',
        resource_id: assignmentId,
        details: 'Traitement terminé malgré une instance de workflow historique désynchronisée.',
      });
    }
    const courier = await createCourierRepository(ctx.supabase).getCourierById(courierId);
    if (!courier) return { ok: false, error: 'Courrier introuvable.' };
    return { ok: true, data: courier };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

/**
 * Approbation simple : elle est tracée et notifiée au secrétariat, sans
 * imputation automatique ni changement de l'emplacement du courrier.
 */
export async function approveDirectorCourierAction(
  courierId: string
): Promise<ActionResult<Courier>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };

  try {
    assertCan(ctx.actor, 'courrier.decider');
    // Tables non incluses dans le typage MVP strict.
     
    const db = ctx.supabase as any;
    const repo = createCourierRepository(ctx.supabase);
    const courier = await repo.getCourierById(courierId);
    if (!courier) return { ok: false, error: 'Courrier introuvable.' };

    const { error: decisionError } = await db.from('decisions').insert({
      courier_id: courierId,
      reviewed_by: ctx.actor.id,
      reviewer_role: ctx.actor.roleCode,
      decision_type: 'APPROUVE',
      priority: courier.priority,
    });
    if (decisionError) throw decisionError;

    await notifySecretariesOfDirectorDecision(ctx.supabase, courier, {
      decisionType: 'APPROUVE',
      instructions: [],
      assignedUnitIds: [],
      priority: courier.priority,
    });

    const updated = await repo.getCourierById(courierId);
    if (!updated) return { ok: false, error: 'Courrier introuvable.' };
    return { ok: true, data: updated };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function listWorkflowTemplatesAction(): Promise<ActionResult<WorkflowTemplate[]>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.lire');
    const data = await createWorkflowRepository(ctx.supabase).listTemplates();
    return { ok: true, data };
  } catch (e) {
    // Super admin fallback if permission seed lag
    try {
      if (ctx.actor.roleCode === 'SUPER_ADMIN') {
        const data = await createWorkflowRepository(ctx.supabase).listTemplates();
        return { ok: true, data };
      }
    } catch {
      /* ignore */
    }
    return { ok: false, error: err(e) };
  }
}

export async function getWorkflowTemplateAction(
  id: string
): Promise<ActionResult<WorkflowTemplate | null>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    const data = await createWorkflowRepository(ctx.supabase).getTemplateById(id);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function createWorkflowDraftAction(input: {
  code: string;
  name: string;
  description?: string;
}): Promise<ActionResult<WorkflowTemplate>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    const data = await createWorkflowRepository(ctx.supabase).createDraft({
      ...input,
      actorId: ctx.actor.id,
    });
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function updateWorkflowMetaAction(
  templateId: string,
  data: { name?: string; description?: string }
): Promise<ActionResult<WorkflowTemplate>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    const tpl = await createWorkflowRepository(ctx.supabase).updateDraftMeta(templateId, data);
    return { ok: true, data: tpl };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function upsertWorkflowStepAction(
  templateId: string,
  step: Omit<WorkflowStep, 'id' | 'templateId'> & { id?: string }
): Promise<ActionResult<WorkflowStep>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    const data = await createWorkflowRepository(ctx.supabase).upsertStep(templateId, step);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function deleteWorkflowStepAction(stepId: string): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    await createWorkflowRepository(ctx.supabase).deleteStep(stepId);
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function upsertWorkflowTransitionAction(
  templateId: string,
  transition: Omit<WorkflowTransition, 'id' | 'templateId'> & { id?: string }
): Promise<ActionResult<WorkflowTransition>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    const data = await createWorkflowRepository(ctx.supabase).upsertTransition(
      templateId,
      transition
    );
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function deleteWorkflowTransitionAction(
  transitionId: string
): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    await createWorkflowRepository(ctx.supabase).deleteTransition(transitionId);
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function publishWorkflowAction(
  templateId: string
): Promise<ActionResult<WorkflowTemplate>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.publier');
    const data = await createWorkflowRepository(ctx.supabase).publishTemplate(
      templateId,
      ctx.actor.id
    );
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function archiveWorkflowAction(
  templateId: string
): Promise<ActionResult<WorkflowTemplate>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.archiver');
    const data = await createWorkflowRepository(ctx.supabase).archiveTemplate(templateId);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function duplicateWorkflowVersionAction(
  templateId: string
): Promise<ActionResult<WorkflowTemplate>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'workflow.creer');
    const data = await createWorkflowRepository(ctx.supabase).duplicateAsNewVersion(templateId);
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

/** CRUD types de courrier */
export async function listCourierTypesAdminAction(): Promise<
  ActionResult<
    Array<{
      id: string;
      code: string;
      name: string;
      defaultPriority: string;
      defaultWorkflowId?: string;
      defaultWorkflowName?: string;
      defaultInstructions: string[];
      defaultUnits: string[];
      active: boolean;
    }>
  >
> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { data, error } = await (ctx.supabase as any)
      .from('courier_types')
      .select('*')
      .order('name');
    if (error) throw error;
    return {
      ok: true,
      data: (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id),
        code: String(r.code),
        name: String(r.name),
        defaultPriority: String(r.default_priority),
        defaultWorkflowId: r.default_workflow_id ? String(r.default_workflow_id) : undefined,
        defaultWorkflowName: r.default_workflow_name
          ? String(r.default_workflow_name)
          : undefined,
        defaultInstructions: (r.default_instructions as string[]) ?? [],
        defaultUnits: (r.default_units as string[]) ?? [],
        active: Boolean(r.active),
      })),
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function saveCourierTypeAction(input: {
  id?: string;
  code: string;
  name: string;
  defaultPriority: string;
  defaultWorkflowId?: string;
  defaultInstructions: string[];
  defaultUnits: string[];
  active: boolean;
}): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'type_courrier.gerer');
    const id = input.id || `dt-${input.code.toLowerCase()}`;
     
    const { error } = await (ctx.supabase as any).from('courier_types').upsert({
      id,
      code: input.code,
      name: input.name,
      default_priority: input.defaultPriority,
      default_workflow_id: input.defaultWorkflowId || null,
      default_instructions: input.defaultInstructions,
      default_units: input.defaultUnits,
      active: input.active,
    });
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function listInstructionsAdminAction(): Promise<
  ActionResult<Array<{ code: string; label: string; category: string; active: boolean }>>
> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
     
    const { data, error } = await (ctx.supabase as any)
      .from('instruction_definitions')
      .select('*')
      .order('label');
    if (error) throw error;
    return {
      ok: true,
      data: (data ?? []).map((r: Record<string, unknown>) => ({
        code: String(r.code),
        label: String(r.label),
        category: String(r.category),
        active: Boolean(r.active),
      })),
    };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

export async function saveInstructionAction(input: {
  code: string;
  label: string;
  category: string;
  active: boolean;
}): Promise<ActionResult<true>> {
  const ctx = await requireCtx();
  if (!ctx.ok) return { ok: false, error: ctx.error };
  try {
    assertCan(ctx.actor, 'type_courrier.gerer');
     
    const { error } = await (ctx.supabase as any).from('instruction_definitions').upsert({
      code: input.code,
      label: input.label,
      category: input.category,
      active: input.active,
    });
    if (error) throw error;
    return { ok: true, data: true };
  } catch (e) {
    return { ok: false, error: err(e) };
  }
}

// silence unused import warning for UserProfile if any
void (null as unknown as UserProfile);
