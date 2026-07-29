'use server';

import {
  createCourierRepository,
  createTransitionService,
  createWorkflowRepository,
} from '@/infrastructure/repositories/factory';
import { loadCurrentActor } from '@/lib/auth/current-actor';
import { assertCan, ForbiddenError } from '@/lib/authorization/can';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { createSupabaseServerClient } from '@/lib/supabase/server';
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
    return { ok: true, data: courier };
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
