import type { SupabaseClient } from '@supabase/supabase-js';
import { can } from '@/lib/authorization/can';
import type { Database } from '@/lib/supabase/database.types';
import type { UserProfile } from '@/lib/types';
import { buildSideEffectList, assertTransitionPermission } from '@/core/application/transition-service';
import type {
  AvailableTransition,
  TransitionPayload,
  WorkflowInstance,
  WorkflowRepository,
  WorkflowSideEffect,
  WorkflowStep,
  WorkflowTemplate,
  WorkflowTransition,
} from '@/core/application/workflow-ports';

type Client = SupabaseClient<Database>;

const GENERIC_CODE = 'ENTRANT_GENERIQUE';

export class SupabaseWorkflowRepository implements WorkflowRepository {
  constructor(private readonly client: Client) {}

  async getPublishedByCode(code: string): Promise<WorkflowTemplate | null> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any)
      .from('workflow_templates')
      .select('*')
      .eq('code', code)
      .eq('status', 'PUBLISHED')
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return this.hydrateTemplate(data);
  }

  async getTemplateById(id: string): Promise<WorkflowTemplate | null> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any)
      .from('workflow_templates')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return this.hydrateTemplate(data);
  }

  async listTemplates(): Promise<WorkflowTemplate[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any)
      .from('workflow_templates')
      .select('*')
      .order('code')
      .order('version', { ascending: false });
    if (error) throw error;
    return Promise.all((data ?? []).map((row: Record<string, unknown>) => this.hydrateTemplate(row)));
  }

  async getInstanceByCourierId(courierId: string): Promise<WorkflowInstance | null> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any)
      .from('workflow_instances')
      .select('*')
      .eq('courier_id', courierId)
      .maybeSingle();
    if (error) throw error;
    return data ? mapInstance(data) : null;
  }

  async startInstance(courierId: string, template: WorkflowTemplate): Promise<WorkflowInstance> {
    const initial = template.steps.find((s) => s.isInitial) ?? template.steps[0];
    if (!initial) throw new Error('Workflow sans étape initiale');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any)
      .from('workflow_instances')
      .insert({
        courier_id: courierId,
        template_id: template.id,
        template_version: template.version,
        current_step_id: initial.id,
        state: 'ACTIVE',
      })
      .select('*')
      .single();
    if (error) throw error;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (this.client as any)
      .from('couriers')
      .update({
        workflow_template_id: template.id,
        workflow_version: template.version,
        current_workflow_step_id: initial.id,
        status: initial.mapsToStatus ?? 'ENREGISTRE',
        current_step: initial.label,
      })
      .eq('id', courierId);

    return mapInstance(data);
  }

  async listAvailableTransitions(
    courierId: string,
    actor: UserProfile
  ): Promise<AvailableTransition[]> {
    const instance = await this.getInstanceByCourierId(courierId);
    if (!instance || instance.state !== 'ACTIVE') return [];

    const template = await this.getTemplateById(instance.templateId);
    if (!template) return [];

    const from = template.transitions.filter((t) => t.fromStepId === instance.currentStepId);
    return from
      .map((t) => ({
        ...t,
        toStep: template.steps.find((s) => s.id === t.toStepId),
        allowed: !t.requiredPermission || can(actor, t.requiredPermission),
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async applyTransition(
    actor: UserProfile,
    courierId: string,
    actionCode: string,
    payload?: TransitionPayload
  ): Promise<{ courierId: string; toStep: WorkflowStep }> {
    let instance = await this.getInstanceByCourierId(courierId);
    if (!instance) {
      // Bootstrap pour courriers Phase 3 créés avant workflow
      const published = await this.getPublishedByCode(GENERIC_CODE);
      if (!published) throw new Error('Aucun workflow générique publié');
      instance = await this.startInstance(courierId, published);
      // Si on démarre à ENREGISTREMENT et action = TRANSMETTRE, on continue
    }

    const template = await this.getTemplateById(instance.templateId);
    if (!template) throw new Error('Template workflow introuvable');
    if (template.status === 'ARCHIVED') throw new Error('Workflow archivé');

    const transition = template.transitions.find(
      (t) => t.fromStepId === instance!.currentStepId && t.actionCode === actionCode
    );
    if (!transition) {
      throw new Error(`Transition ${actionCode} non disponible à cette étape`);
    }

    assertTransitionPermission(actor, transition.requiredPermission);

    if (transition.requiresReason && !payload?.reason?.trim()) {
      throw new Error('Un motif est obligatoire pour cette action');
    }

    const toStep = template.steps.find((s) => s.id === transition.toStepId);
    if (!toStep) throw new Error('Étape cible introuvable');

    // Side effects avant mise à jour d'étape (besoin du contexte décision)
    for (const effect of transition.sideEffects) {
      await this.runSideEffect(effect, {
        actor,
        courierId,
        payload,
        toStep,
        template,
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: instErr } = await (this.client as any)
      .from('workflow_instances')
      .update({
        current_step_id: toStep.id,
        state: toStep.isTerminal ? 'COMPLETED' : 'ACTIVE',
        completed_at: toStep.isTerminal ? new Date().toISOString() : null,
        last_error: null,
      })
      .eq('id', instance.id);
    if (instErr) throw instErr;

    const statusUpdate: Record<string, unknown> = {
      current_workflow_step_id: toStep.id,
      current_step: toStep.label,
    };
    if (toStep.mapsToStatus) statusUpdate.status = toStep.mapsToStatus;
    if (toStep.isTerminal) statusUpdate.closed_at = new Date().toISOString();

    // CLASSER maps to REJETE step but should be TERMINE - handle via action
    if (actionCode === 'CLASSER') {
      statusUpdate.status = 'TERMINE';
      statusUpdate.current_step = 'Classé directement';
    }
    if (actionCode === 'REJETER') {
      statusUpdate.status = 'REJETE';
    }
    if (actionCode === 'TRANSMETTRE_UNITES' || actionCode === 'IMPUTER' || actionCode === 'VISER_SIGNER') {
      if (actionCode !== 'VISER_SIGNER' || (payload?.assignedUnitIds?.length ?? 0) > 0) {
        // After IMPUTER we land on DECISION step which maps to IMPUTE — then often need TRANSMETTRE_UNITES
        // For MVP: IMPUTER/VISER_SIGNER also jump status to IMPUTE and create assignments (already done)
      }
    }
    if (actionCode === 'ACCUSER_RECEPTION' || actionCode === 'PRENDRE_EN_CHARGE') {
      statusUpdate.status = 'EN_TRAITEMENT';
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: courierErr } = await (this.client as any)
      .from('couriers')
      .update(statusUpdate)
      .eq('id', courierId);
    if (courierErr) throw courierErr;

    await this.client.from('audit_logs').insert({
      actor_id: isUuid(actor.id) ? actor.id : null,
      actor_name: actor.fullName,
      actor_role: actor.roleCode,
      action: `WF_${actionCode}`,
      resource_type: 'Courier',
      resource_id: courierId,
      details: `${transition.label} → ${toStep.label}`,
    });

    return { courierId, toStep };
  }

  async createDraft(input: {
    code: string;
    name: string;
    description?: string;
    actorId?: string;
  }): Promise<WorkflowTemplate> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any)
      .from('workflow_templates')
      .insert({
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        version: 1,
        status: 'DRAFT',
        created_by: input.actorId && isUuid(input.actorId) ? input.actorId : null,
      })
      .select('*')
      .single();
    if (error) throw error;
    return this.hydrateTemplate(data);
  }

  async updateDraftMeta(
    templateId: string,
    data: { name?: string; description?: string }
  ): Promise<WorkflowTemplate> {
    const tpl = await this.requireDraft(templateId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client as any)
      .from('workflow_templates')
      .update({
        name: data.name ?? tpl.name,
        description: data.description ?? tpl.description ?? null,
      })
      .eq('id', templateId);
    if (error) throw error;
    return (await this.getTemplateById(templateId))!;
  }

  async upsertStep(
    templateId: string,
    step: Omit<WorkflowStep, 'id' | 'templateId'> & { id?: string }
  ): Promise<WorkflowStep> {
    await this.requireDraft(templateId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = this.client as any;
    if (step.id) {
      const { data, error } = await db
        .from('workflow_steps')
        .update({
          code: step.code,
          label: step.label,
          step_type: step.stepType,
          role_hint: step.roleHint ?? null,
          sort_order: step.sortOrder,
          maps_to_status: step.mapsToStatus ?? null,
          is_initial: step.isInitial,
          is_terminal: step.isTerminal,
          config: step.config ?? {},
        })
        .eq('id', step.id)
        .select('*')
        .single();
      if (error) throw error;
      return mapStep(data);
    }
    const { data, error } = await db
      .from('workflow_steps')
      .insert({
        template_id: templateId,
        code: step.code,
        label: step.label,
        step_type: step.stepType,
        role_hint: step.roleHint ?? null,
        sort_order: step.sortOrder,
        maps_to_status: step.mapsToStatus ?? null,
        is_initial: step.isInitial,
        is_terminal: step.isTerminal,
        config: step.config ?? {},
      })
      .select('*')
      .single();
    if (error) throw error;
    return mapStep(data);
  }

  async deleteStep(stepId: string): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: step } = await (this.client as any)
      .from('workflow_steps')
      .select('template_id')
      .eq('id', stepId)
      .maybeSingle();
    if (step) await this.requireDraft(step.template_id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client as any).from('workflow_steps').delete().eq('id', stepId);
    if (error) throw error;
  }

  async upsertTransition(
    templateId: string,
    transition: Omit<WorkflowTransition, 'id' | 'templateId'> & { id?: string }
  ): Promise<WorkflowTransition> {
    await this.requireDraft(templateId);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = this.client as any;
    const row = {
      template_id: templateId,
      from_step_id: transition.fromStepId,
      to_step_id: transition.toStepId,
      action_code: transition.actionCode,
      label: transition.label,
      required_permission: transition.requiredPermission ?? null,
      requires_reason: transition.requiresReason,
      side_effects: transition.sideEffects ?? [],
      sort_order: transition.sortOrder,
    };
    if (transition.id) {
      const { data, error } = await db
        .from('workflow_transitions')
        .update(row)
        .eq('id', transition.id)
        .select('*')
        .single();
      if (error) throw error;
      return mapTransition(data);
    }
    const { data, error } = await db.from('workflow_transitions').insert(row).select('*').single();
    if (error) throw error;
    return mapTransition(data);
  }

  async deleteTransition(transitionId: string): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: tr } = await (this.client as any)
      .from('workflow_transitions')
      .select('template_id')
      .eq('id', transitionId)
      .maybeSingle();
    if (tr) await this.requireDraft(tr.template_id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client as any)
      .from('workflow_transitions')
      .delete()
      .eq('id', transitionId);
    if (error) throw error;
  }

  async publishTemplate(templateId: string, actorId?: string): Promise<WorkflowTemplate> {
    const tpl = await this.requireDraft(templateId);
    if (tpl.steps.length === 0) throw new Error('Impossible de publier un workflow sans étapes');
    if (!tpl.steps.some((s) => s.isInitial)) {
      throw new Error('Une étape initiale est requise');
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client as any)
      .from('workflow_templates')
      .update({
        status: 'PUBLISHED',
        published_at: new Date().toISOString(),
        published_by: actorId && isUuid(actorId) ? actorId : null,
      })
      .eq('id', templateId);
    if (error) throw error;
    return (await this.getTemplateById(templateId))!;
  }

  async archiveTemplate(templateId: string): Promise<WorkflowTemplate> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client as any)
      .from('workflow_templates')
      .update({ status: 'ARCHIVED' })
      .eq('id', templateId);
    if (error) throw error;
    return (await this.getTemplateById(templateId))!;
  }

  async duplicateAsNewVersion(templateId: string): Promise<WorkflowTemplate> {
    const source = await this.getTemplateById(templateId);
    if (!source) throw new Error('Template introuvable');

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: maxRow } = await (this.client as any)
      .from('workflow_templates')
      .select('version')
      .eq('code', source.code)
      .order('version', { ascending: false })
      .limit(1)
      .maybeSingle();
    const nextVersion = (maxRow?.version ?? source.version) + 1;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: created, error } = await (this.client as any)
      .from('workflow_templates')
      .insert({
        code: source.code,
        name: source.name,
        description: source.description ?? null,
        version: nextVersion,
        status: 'DRAFT',
        direction: source.direction ?? 'ENTRANT',
      })
      .select('*')
      .single();
    if (error) throw error;

    const stepIdMap = new Map<string, string>();
    for (const step of source.steps) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: newStep, error: stepErr } = await (this.client as any)
        .from('workflow_steps')
        .insert({
          template_id: created.id,
          code: step.code,
          label: step.label,
          step_type: step.stepType,
          role_hint: step.roleHint ?? null,
          sort_order: step.sortOrder,
          maps_to_status: step.mapsToStatus ?? null,
          is_initial: step.isInitial,
          is_terminal: step.isTerminal,
          config: step.config ?? {},
        })
        .select('*')
        .single();
      if (stepErr) throw stepErr;
      stepIdMap.set(step.id, newStep.id);
    }

    for (const tr of source.transitions) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: trErr } = await (this.client as any).from('workflow_transitions').insert({
        template_id: created.id,
        from_step_id: stepIdMap.get(tr.fromStepId),
        to_step_id: stepIdMap.get(tr.toStepId),
        action_code: tr.actionCode,
        label: tr.label,
        required_permission: tr.requiredPermission ?? null,
        requires_reason: tr.requiresReason,
        side_effects: tr.sideEffects ?? [],
        sort_order: tr.sortOrder,
      });
      if (trErr) throw trErr;
    }

    return (await this.getTemplateById(created.id))!;
  }

  private async requireDraft(templateId: string): Promise<WorkflowTemplate> {
    const tpl = await this.getTemplateById(templateId);
    if (!tpl) throw new Error('Template introuvable');
    if (tpl.status !== 'DRAFT') {
      throw new Error('Seul un brouillon est modifiable — dupliquez en nouvelle version');
    }
    return tpl;
  }

  private async hydrateTemplate(row: Record<string, unknown>): Promise<WorkflowTemplate> {
    const id = String(row.id);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: steps } = await (this.client as any)
      .from('workflow_steps')
      .select('*')
      .eq('template_id', id)
      .order('sort_order');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: transitions } = await (this.client as any)
      .from('workflow_transitions')
      .select('*')
      .eq('template_id', id)
      .order('sort_order');

    return {
      id,
      code: String(row.code),
      name: String(row.name),
      description: row.description ? String(row.description) : undefined,
      version: Number(row.version),
      status: row.status as WorkflowTemplate['status'],
      direction: (row.direction as 'ENTRANT' | 'SORTANT') ?? undefined,
      publishedAt: row.published_at ? String(row.published_at) : undefined,
      steps: (steps ?? []).map(mapStep),
      transitions: (transitions ?? []).map(mapTransition),
    };
  }

  private async runSideEffect(
    effect: WorkflowSideEffect,
    ctx: {
      actor: UserProfile;
      courierId: string;
      payload?: TransitionPayload;
      toStep: WorkflowStep;
      template: WorkflowTemplate;
    }
  ): Promise<void> {
    const { actor, courierId, payload } = ctx;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const db = this.client as any;

    if (effect === 'RECORD_DECISION') {
      if (!isUuid(actor.id)) throw new Error('Acteur invalide pour enregistrer une décision');
      const decisionType = payload?.decisionType ?? 'IMPUTE';
      const { data: decision, error } = await db
        .from('decisions')
        .insert({
          courier_id: courierId,
          reviewed_by: actor.id,
          reviewer_role: actor.roleCode,
          decision_type: decisionType,
          priority: payload?.priority ?? 'NORMALE',
          deadline: payload?.deadline ?? null,
          observation_dfm_adjoint: payload?.observationDfmAdjoint ?? null,
          observation_dfm: payload?.observationDfm ?? null,
          rejection_reason: payload?.reason ?? null,
        })
        .select('*')
        .single();
      if (error) throw error;

      const instructions = payload?.instructions ?? [];
      if (instructions.length > 0) {
        const rows = instructions.map((code) => ({
          decision_id: decision.id,
          instruction_code: code,
        }));
        const { error: instErr } = await db.from('decision_instructions').insert(rows);
        if (instErr) throw instErr;
      }

      // stash decision id for CREATE_ASSIGNMENTS via payload mutation
      (payload as TransitionPayload & { _decisionId?: string })._decisionId = decision.id;
    }

    if (effect === 'CREATE_ASSIGNMENTS') {
      const unitIds = payload?.assignedUnitIds ?? [];
      if (unitIds.length === 0) return;
      const decisionId =
        (payload as TransitionPayload & { _decisionId?: string })?._decisionId ?? null;
      const rows = unitIds.map((unitId, index) => ({
        courier_id: courierId,
        decision_id: decisionId,
        unit_id: unitId,
        is_main_recipient: index === 0,
        status: 'ASSIGNEE',
      }));
      const { error } = await db.from('assignments').insert(rows);
      if (error) throw error;

      if (payload?.priority) {
        await db
          .from('couriers')
          .update({
            priority: payload.priority,
            deadline: payload.deadline ?? null,
          })
          .eq('id', courierId);
      }
    }

    if (effect === 'APPLY_SIGNATURE') {
      const { data: docs } = await db
        .from('courier_documents')
        .select('*')
        .eq('courier_id', courierId)
        .order('uploaded_at', { ascending: true })
        .limit(1);
      const orig = docs?.[0];
      if (!orig) return;
      const { error } = await db.from('courier_documents').insert({
        courier_id: courierId,
        title: `Signé — ${orig.title}`,
        category: 'VERSION_SIGNEE',
        file_name: `SIGNE_${orig.file_name}`,
        file_size: orig.file_size,
        mime_type: orig.mime_type,
        storage_path: orig.storage_path,
        version: Number(orig.version ?? 1) + 1,
        signed_by: isUuid(actor.id) ? actor.id : null,
        signed_at: new Date().toISOString(),
        uploaded_by: isUuid(actor.id) ? actor.id : null,
      });
      if (error) throw error;
    }

    if (effect === 'UPDATE_ASSIGNMENT') {
      if (!payload?.assignmentId) throw new Error('assignmentId requis');
      const status = payload.assignmentStatus ?? 'RECUE';
      const update: Record<string, unknown> = { status };
      if (status === 'RECUE' || status === 'EN_COURS') {
        update.acknowledged_at = new Date().toISOString();
        update.acknowledged_by = isUuid(actor.id) ? actor.id : null;
      }
      if (status === 'REJETEE_ERREUR') {
        update.rejection_reason = payload.reason ?? null;
        update.notes = payload.notes ?? null;
      }
      const { error } = await db.from('assignments').update(update).eq('id', payload.assignmentId);
      if (error) throw error;
    }

    if (effect === 'COMPLETE_ASSIGNMENT') {
      if (!payload?.assignmentId) throw new Error('assignmentId requis');
      const { error } = await db
        .from('assignments')
        .update({
          status: 'TERMINEE',
          completed_at: new Date().toISOString(),
          notes: payload.notes ?? null,
        })
        .eq('id', payload.assignmentId);
      if (error) throw error;

      if (payload.attachmentName) {
        await db.from('courier_documents').insert({
          courier_id: courierId,
          title: payload.attachmentName,
          category: 'REPONSE',
          file_name: payload.attachmentName,
          file_size: 0,
          mime_type: 'application/pdf',
          storage_path: `pending/${courierId}/${payload.attachmentName}`,
          uploaded_by: isUuid(actor.id) ? actor.id : null,
        });
      }
    }
  }
}

function mapStep(row: Record<string, unknown>): WorkflowStep {
  return {
    id: String(row.id),
    templateId: String(row.template_id),
    code: String(row.code),
    label: String(row.label),
    stepType: row.step_type as WorkflowStep['stepType'],
    roleHint: row.role_hint ? String(row.role_hint) : undefined,
    sortOrder: Number(row.sort_order ?? 0),
    mapsToStatus: row.maps_to_status ? String(row.maps_to_status) : undefined,
    isInitial: Boolean(row.is_initial),
    isTerminal: Boolean(row.is_terminal),
    config: (row.config as Record<string, unknown>) ?? {},
  };
}

function mapTransition(row: Record<string, unknown>): WorkflowTransition {
  return {
    id: String(row.id),
    templateId: String(row.template_id),
    fromStepId: String(row.from_step_id),
    toStepId: String(row.to_step_id),
    actionCode: String(row.action_code),
    label: String(row.label),
    requiredPermission: row.required_permission ? String(row.required_permission) : undefined,
    requiresReason: Boolean(row.requires_reason),
    sideEffects: buildSideEffectList(row.side_effects),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

function mapInstance(row: Record<string, unknown>): WorkflowInstance {
  return {
    id: String(row.id),
    courierId: String(row.courier_id),
    templateId: String(row.template_id),
    templateVersion: Number(row.template_version),
    currentStepId: String(row.current_step_id),
    state: row.state as WorkflowInstance['state'],
    startedAt: String(row.started_at),
    completedAt: row.completed_at ? String(row.completed_at) : undefined,
    lastError: row.last_error ? String(row.last_error) : undefined,
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}
