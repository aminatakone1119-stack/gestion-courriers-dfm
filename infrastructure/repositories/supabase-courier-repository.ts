import type { SupabaseClient } from '@supabase/supabase-js';
import { assertCan } from '@/lib/authorization/can';
import type { Database } from '@/lib/supabase/database.types';
import type {
  Assignment,
  Courier,
  CourierDocument,
  CourierListFilters,
  CourierListItem,
  PaginatedResult,
  UserProfile,
} from '@/lib/types';
import type {
  CourierRepository,
  RecordDecisionInput,
  RegisterIncomingInput,
  RegisterOutgoingInput,
  UpdateOutgoingInput,
} from '@/core/application/ports';

type Client = SupabaseClient<Database>;
type CourierRow = Database['public']['Tables']['couriers']['Row'];
type DocumentRow = Database['public']['Tables']['courier_documents']['Row'];

const COURIER_LIST_COLUMNS = [
  'id', 'direction', 'internal_number', 'external_reference', 'reception_date',
  'document_date', 'sender', 'recipient_external', 'subject', 'courier_type',
  'priority', 'confidentiality', 'status', 'registered_by', 'origin_unit_id',
  'current_step', 'deadline', 'closed_at', 'created_at', 'updated_at',
].join(',');

export type AttachDocumentInput = {
  title: string;
  category: CourierDocument['category'];
  fileName: string;
  fileSize: number;
  mimeType: string;
  storagePath: string;
};

/**
 * Repository Supabase — lecture/écriture PostgreSQL + Storage.
 */
export class SupabaseCourierRepository implements CourierRepository {
  constructor(private readonly client: Client) {}

  async listCourierItems(
    actor: UserProfile,
    filters: CourierListFilters = {}
  ): Promise<PaginatedResult<CourierListItem>> {
    const pageSize = filters.pageSize === 30 || filters.pageSize === 50 ? filters.pageSize : 20;
    const page = Math.max(1, Math.floor(filters.page ?? 1));
    const from = (page - 1) * pageSize;
    const assignedCourierIds = await this.resolveAssignedCourierIds(actor, filters);

    if (assignedCourierIds && assignedCourierIds.length === 0) {
      return { items: [], page, pageSize, total: 0, totalPages: 0 };
    }

    let query = (this.client as any)
      .from('couriers')
      .select(COURIER_LIST_COLUMNS, { count: 'exact' });

    if (filters.direction) query = query.eq('direction', filters.direction);
    if (filters.status && filters.status !== 'ALL') query = query.eq('status', filters.status);
    if (filters.priority && filters.priority !== 'ALL') query = query.eq('priority', filters.priority);
    if (filters.dateFrom) query = query.gte('document_date', filters.dateFrom);
    if (filters.dateTo) query = query.lte('document_date', filters.dateTo);
    if (filters.archived === true) {
      query = query.or('status.eq.ARCHIVE,closed_at.not.is.null');
    } else if (filters.archived === false) {
      query = query.is('closed_at', null).neq('status', 'ARCHIVE');
    }
    if (
      filters.direction === 'ENTRANT' &&
      (actor.roleCode === 'DIRECTRICE' || actor.roleCode === 'DFM_ADJOINTE')
    ) {
      query = query.neq('status', 'ENREGISTRE');
    }
    if (assignedCourierIds) query = query.in('id', assignedCourierIds);

    const search = filters.search?.trim().slice(0, 120).replace(/[(),]/g, ' ');
    if (search) {
      query = query.or(
        `internal_number.ilike.%${search}%,external_reference.ilike.%${search}%,sender.ilike.%${search}%,recipient_external.ilike.%${search}%,subject.ilike.%${search}%`
      );
    }

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);
    if (error) throw error;

    const total = count ?? 0;
    return {
      items: (data ?? []).map(mapCourierListRow),
      page,
      pageSize,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / pageSize),
    };
  }

  private async resolveAssignedCourierIds(
    actor: UserProfile,
    filters: CourierListFilters
  ): Promise<string[] | null> {
    const restrictToActor = filters.direction === 'ENTRANT' && (
      actor.roleCode === 'CHEF_UNITE' || actor.roleCode === 'AGENT_TRAITEMENT'
    );
    if (!restrictToActor && !filters.assignedUnitId && !filters.assignedUserId) return null;

    let query = (this.client as any).from('assignments').select('courier_id');
    if (restrictToActor) {
      query = query.or(`unit_id.eq.${actor.unitId},assigned_user_id.eq.${actor.id}`);
    }
    if (filters.assignedUnitId) query = query.eq('unit_id', filters.assignedUnitId);
    if (filters.assignedUserId) query = query.eq('assigned_user_id', filters.assignedUserId);
    const { data, error } = await query;
    if (error) throw error;
    const courierIds = (data ?? []).map((row: { courier_id: string }) => String(row.courier_id));
    return [...new Set<string>(courierIds)];
  }

  async listCouriers(): Promise<Courier[]> {
    return this.listIncomingCouriers();
  }

  async listIncomingCouriers(): Promise<Courier[]> {
     
    const { data, error } = await (this.client as any)
      .from('couriers')
      .select('*, courier_documents(*)')
      .eq('direction', 'ENTRANT')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return this.mapCourierListRows(
      (data ?? []) as Array<CourierRow & { courier_documents?: DocumentRow[] }>
    );
  }

  async getCourierById(id: string): Promise<Courier | null> {
     
    const { data, error } = await (this.client as any)
      .from('couriers')
      .select('*, courier_documents(*)')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data
      ? this.mapCourierWithDocs(data as CourierRow & { courier_documents?: DocumentRow[] })
      : null;
  }

  async listCourierTypeNames(): Promise<string[]> {
     
    const { data, error } = await (this.client as any)
      .from('courier_types')
      .select('name')
      .eq('active', true)
      .order('name');

    if (error) throw error;
    const names = (data ?? []).map((r: { name: string }) => r.name).filter(Boolean);
    return names.length > 0
      ? names
      : ['Courrier général', 'Demande de stage', 'Note de service', 'Facture'];
  }

  /** Aperçu non consommateur de la séquence (lecture next_number). */
  async peekNextInternalNumber(sequenceKey = 'ENTRANT'): Promise<string> {
    const year = new Date().getFullYear();
     
    const { data, error } = await (this.client as any)
      .from('numbering_sequences')
      .select('next_number, pad_length, suffix')
      .eq('sequence_key', sequenceKey)
      .eq('year', year)
      .maybeSingle();

    if (error) throw error;

    const next = data?.next_number ?? 1;
    const pad = data?.pad_length ?? 4;
    const suffix = data?.suffix ?? 'DFM-MTFPDS';
    const rank = String(next).padStart(pad, '0');
    return sequenceKey === 'SORTANT'
      ? `N°${year}-${rank}/${suffix}`
      : `N°${year}-E${rank}/${suffix}`;
  }

  async findPotentialDuplicate(
    sender: string,
    externalReference?: string,
    subject?: string
  ): Promise<Courier | null> {
    if (sender.trim().length < 3) return null;

     
    let query = (this.client as any)
      .from('couriers')
      .select('*, courier_documents(*)')
      .eq('direction', 'ENTRANT')
      .ilike('sender', `%${sender.trim()}%`)
      .limit(20);

    if (externalReference?.trim()) {
      query = query.eq('external_reference', externalReference.trim());
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = (data ?? []) as Array<CourierRow & { courier_documents?: DocumentRow[] }>;
    if (rows.length === 0) return null;

    if (externalReference?.trim()) {
      return this.mapCourierWithDocs(rows[0]);
    }

    const subjectNeedle = (subject ?? '').trim().toLowerCase().slice(0, 15);
    if (!subjectNeedle) return null;

    const match = rows.find((r) => (r.subject ?? '').toLowerCase().includes(subjectNeedle));
    return match ? this.mapCourierWithDocs(match) : null;
  }

  async registerIncoming(actor: UserProfile, data: RegisterIncomingInput): Promise<Courier> {
    assertCan(actor, 'courrier.entrant.creer');

    const { data: numberData, error: numberError } = await this.client.rpc('next_internal_number', {
      p_sequence_key: 'ENTRANT',
    });
    if (numberError) throw numberError;

    const unitId = actor.unitId && actor.unitId.length > 0 ? actor.unitId : null;

    const { data: inserted, error } = await this.client
      .from('couriers')
      .insert({
        direction: 'ENTRANT',
        internal_number: numberData as string,
        external_reference: data.externalReference ?? null,
        reception_date: data.receptionDate,
        document_date: data.documentDate,
        sender: data.sender,
        subject: data.subject,
        courier_type: data.courierType,
        priority: data.priority,
        confidentiality: data.confidentiality,
        status: 'ENREGISTRE',
        registered_by: isUuid(actor.id) ? actor.id : null,
        origin_unit_id: unitId,
        current_step: 'Enregistré - En attente de soumission',
      })
      .select('*')
      .single();

    if (error) throw error;

    // Démarrer l'instance workflow (type → workflow publié, sinon générique)
    try {
      const wf = new (
        await import('@/infrastructure/repositories/supabase-workflow-repository')
      ).SupabaseWorkflowRepository(this.client);

       
      const { data: typeRow } = await (this.client as any)
        .from('courier_types')
        .select('default_workflow_id')
        .eq('name', data.courierType)
        .maybeSingle();

      let template = typeRow?.default_workflow_id
        ? await wf.getTemplateById(typeRow.default_workflow_id)
        : null;
      if (!template || template.status !== 'PUBLISHED') {
        template = await wf.getPublishedByCode('ENTRANT_GENERIQUE');
      }
      if (template) {
        await wf.startInstance(inserted.id, template);

        // Registration belongs to the secretariat. Workflow configuration must
        // never expose a new incoming courier to management automatically.
        const { error: resetStatusError } = await this.client
          .from('couriers')
          .update({
            status: 'ENREGISTRE',
            current_step: 'Enregistre - En attente de transmission',
          })
          .eq('id', inserted.id);
        if (resetStatusError) throw resetStatusError;
      }
    } catch (wfErr) {
      console.error('Workflow bootstrap failed', wfErr);
    }

    await this.client.from('audit_logs').insert({
      actor_id: inserted.registered_by,
      actor_name: actor.fullName,
      actor_role: actor.roleCode,
      action: 'COURIER_REGISTERED',
      resource_type: 'Courier',
      resource_id: inserted.id,
      details: `Enregistrement du courrier N° ${inserted.internal_number}`,
    });

    return (await this.getCourierById(inserted.id)) ?? mapCourierRow(inserted, []);
  }

  async attachDocument(
    actor: UserProfile,
    courierId: string,
    doc: AttachDocumentInput
  ): Promise<Courier> {
    const { error } = await this.client.from('courier_documents').insert({
      courier_id: courierId,
      title: doc.title,
      category: doc.category,
      file_name: doc.fileName,
      file_size: doc.fileSize,
      mime_type: doc.mimeType,
      storage_path: doc.storagePath,
      version: 1,
      uploaded_by: isUuid(actor.id) ? actor.id : null,
    });

    if (error) throw error;

    const refreshed = await this.getCourierById(courierId);
    if (!refreshed) throw new Error('Courrier introuvable après rattachement document.');
    return refreshed;
  }

  async submitToReview(actor: UserProfile, courierId: string): Promise<Courier> {
    const courier = await this.getCourierById(courierId);
    if (courier?.direction === 'SORTANT') {
      assertCan(actor, 'courrier.sortant.enregistrer');
      if (courier.status !== 'ENREGISTRE') throw new Error('Ce courrier sortant a déjà été transmis.');
      const { error } = await this.client
        .from('couriers')
        .update({ status: 'EN_ATTENTE_SIGNATURE', current_step: 'En attente de signature de la Directrice' })
        .eq('id', courierId);
      if (error) throw error;
      return (await this.getCourierById(courierId))!;
    }
    if (courier?.direction === 'ENTRANT' && courier.status === 'REJETE') {
      assertCan(actor, 'courrier.entrant.transmettre_examen');
      const { error } = await this.client
        .from('couriers')
        .update({ status: 'A_EXAMINER', current_step: 'Renvoyé à la Directrice après correction', closed_at: null })
        .eq('id', courierId);
      if (error) throw error;
      await (this.client as any).from('workflow_instances').update({ state: 'ACTIVE', completed_at: null }).eq('courier_id', courierId);
      return (await this.getCourierById(courierId))!;
    }
    const { TransitionService } = await import('@/core/application/transition-service');
    const { SupabaseWorkflowRepository } = await import(
      '@/infrastructure/repositories/supabase-workflow-repository'
    );
    const service = new TransitionService(new SupabaseWorkflowRepository(this.client), this);
    return service.submitToReview(actor, courierId);
  }

  async recordDecision(
    actor: UserProfile,
    courierId: string,
    data: RecordDecisionInput
  ): Promise<Courier> {
    // Le rejet est une décision terminale : il ne doit pas échouer si une
    // ancienne instance de workflow est restée sur une étape intermédiaire.
    if (data.decisionType === 'REJETE') {
      assertCan(actor, 'courrier.decider');
      if (!data.rejectionReason?.trim()) throw new Error('Un motif de rejet est obligatoire.');
      const existing = await this.getCourierById(courierId);
      if (!existing) throw new Error('Courrier introuvable.');
      const db = this.client as any;
      const { error: decisionError } = await db.from('decisions').insert({
        courier_id: courierId,
        reviewed_by: actor.id,
        reviewer_role: actor.roleCode,
        decision_type: 'REJETE',
        priority: data.priority ?? existing.priority,
        rejection_reason: data.rejectionReason.trim(),
      });
      if (decisionError) throw decisionError;
      const { error: courierError } = await db.from('couriers').update({
        status: 'REJETE',
        current_step: `Rejeté par la Directrice — motif : ${data.rejectionReason.trim()}`,
        closed_at: new Date().toISOString(),
      }).eq('id', courierId);
      if (courierError) throw courierError;
      await db.from('workflow_instances').update({ state: 'COMPLETED', completed_at: new Date().toISOString() }).eq('courier_id', courierId);
      const updated = await this.getCourierById(courierId);
      if (!updated) throw new Error('Courrier introuvable après rejet.');
      return updated;
    }
    const { TransitionService, resolveActionCodeForDecision } = await import(
      '@/core/application/transition-service'
    );
    const { SupabaseWorkflowRepository } = await import(
      '@/infrastructure/repositories/supabase-workflow-repository'
    );
    const service = new TransitionService(new SupabaseWorkflowRepository(this.client), this);
    const actionCode = resolveActionCodeForDecision(data.decisionType, data.applySignature);
    return service.applyDirectorAction(actor, courierId, actionCode, data);
  }

  async acknowledgeAssignment(
    actor: UserProfile,
    assignmentId: string,
    status: Extract<Assignment['status'], 'RECUE' | 'EN_COURS' | 'REJETEE_ERREUR'>,
    notes?: string
  ): Promise<Courier> {
     
    const { data: assignment, error } = await (this.client as any)
      .from('assignments')
      .select('courier_id')
      .eq('id', assignmentId)
      .single();
    if (error || !assignment) throw error ?? new Error('Affectation introuvable');

    const { TransitionService } = await import('@/core/application/transition-service');
    const { SupabaseWorkflowRepository } = await import(
      '@/infrastructure/repositories/supabase-workflow-repository'
    );
    const service = new TransitionService(new SupabaseWorkflowRepository(this.client), this);

    const actionCode =
      status === 'REJETEE_ERREUR'
        ? 'SIGNALER_ERREUR'
        : 'ACCUSER_RECEPTION';

    return service.applyUnitAction(actor, assignment.courier_id, actionCode, {
      assignmentId,
      assignmentStatus: status,
      notes,
      reason: notes,
    });
  }

  async completeAssignment(
    actor: UserProfile,
    assignmentId: string,
    notes: string,
    attachmentName?: string
  ): Promise<Courier> {
     
    const { data: assignment, error } = await (this.client as any)
      .from('assignments')
      .select('courier_id')
      .eq('id', assignmentId)
      .single();
    if (error || !assignment) throw error ?? new Error('Affectation introuvable');

    const { TransitionService } = await import('@/core/application/transition-service');
    const { SupabaseWorkflowRepository } = await import(
      '@/infrastructure/repositories/supabase-workflow-repository'
    );
    const service = new TransitionService(new SupabaseWorkflowRepository(this.client), this);
    return service.applyUnitAction(actor, assignment.courier_id, 'TERMINER_TRAITEMENT', {
      assignmentId,
      notes,
      attachmentName,
    });
  }

  async listOutgoingCouriers(): Promise<Courier[]> {
     
    const { data, error } = await (this.client as any)
      .from('couriers')
      .select('*, courier_documents(*)')
      .eq('direction', 'SORTANT')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return this.mapCourierListRows(
      (data ?? []) as Array<CourierRow & { courier_documents?: DocumentRow[] }>
    );
  }

  async registerOutgoing(actor: UserProfile, data: RegisterOutgoingInput): Promise<Courier> {
    assertCan(actor, 'courrier.sortant.creer');

    const { data: numberData, error: numberError } = await this.client.rpc('next_internal_number', {
      p_sequence_key: 'SORTANT',
    });
    if (numberError) throw numberError;

    const today = new Date().toISOString().slice(0, 10);
    const unitId = actor.unitId && actor.unitId.length > 0 ? actor.unitId : null;

    const { data: inserted, error } = await this.client
      .from('couriers')
      .insert({
        direction: 'SORTANT',
        internal_number: numberData as string,
        reception_date: today,
        document_date: data.documentDate ?? today,
        sender: 'Direction des Finances et du Matériel (DFM-MTFPDS)',
        recipient_external: data.recipientExternal,
        subject: data.subject,
        description: data.description ?? null,
        courier_type: data.courierType,
        priority: data.priority ?? 'NORMALE',
        confidentiality: data.confidentiality ?? 'PUBLIC',
        status: 'ENREGISTRE',
        registered_by: isUuid(actor.id) ? actor.id : null,
        origin_unit_id: unitId,
        linked_courier_id: data.linkedCourierId || null,
        current_step: 'Enregistré — à transmettre à la Directrice pour signature',
      })
      .select('*')
      .single();

    if (error) throw error;

    if (data.fileName) {
      await this.client.from('courier_documents').insert({
        courier_id: inserted.id,
        title: data.fileName,
        category: 'REPONSE',
        file_name: data.fileName,
        file_size: 0,
        mime_type: 'application/pdf',
        storage_path: `pending/${inserted.id}/${data.fileName}`,
        uploaded_by: isUuid(actor.id) ? actor.id : null,
      });
    }

    await this.client.from('audit_logs').insert({
      actor_id: isUuid(actor.id) ? actor.id : null,
      actor_name: actor.fullName,
      actor_role: actor.roleCode,
      action: 'OUTGOING_COURIER_REGISTERED',
      resource_type: 'Courier',
      resource_id: inserted.id,
      details: `Courrier sortant N° ${inserted.internal_number} pour ${data.recipientExternal}`,
    });

    return (await this.getCourierById(inserted.id)) ?? mapCourierRow(inserted, []);
  }

  async updateOutgoing(
    actor: UserProfile,
    courierId: string,
    data: UpdateOutgoingInput
  ): Promise<Courier> {
    assertCan(actor, 'courrier.sortant.enregistrer');

    const existing = await this.getCourierById(courierId);
    if (!existing || existing.direction !== 'SORTANT') {
      throw new Error('Courrier sortant introuvable');
    }
    if (existing.status !== 'ENREGISTRE') {
      throw new Error('Ce courrier transmis à la directrice ne peut plus être modifié.');
    }

    const { error } = await this.client
      .from('couriers')
      .update({
        recipient_external: data.recipientExternal ?? existing.recipientExternal ?? null,
        subject: data.subject ?? existing.subject,
        document_date: data.documentDate ?? existing.documentDate ?? null,
        description: data.description ?? existing.description ?? null,
        linked_courier_id:
          data.linkedCourierId === null
            ? null
            : data.linkedCourierId ?? existing.linkedCourierId ?? null,
        priority: data.priority ?? existing.priority,
      })
      .eq('id', courierId);
    if (error) throw error;

    await this.client.from('audit_logs').insert({
      actor_id: isUuid(actor.id) ? actor.id : null,
      actor_name: actor.fullName,
      actor_role: actor.roleCode,
      action: 'OUTGOING_COURIER_UPDATED',
      resource_type: 'Courier',
      resource_id: courierId,
      details: `Modification du sortant ${existing.internalNumber}`,
    });

    return (await this.getCourierById(courierId))!;
  }

  async dispatchOutgoing(actor: UserProfile, courierId: string): Promise<Courier> {
    assertCan(actor, 'courrier.sortant.expedier');

    const existing = await this.getCourierById(courierId);
    if (!existing || existing.direction !== 'SORTANT') {
      throw new Error('Courrier sortant introuvable');
    }
    if (existing.status !== 'PRET_EXPEDITION') {
      throw new Error('Déjà expédié');
    }

    const { error } = await this.client
      .from('couriers')
      .update({
        status: 'TERMINE',
        current_step: 'Expédié aux destinataires',
        closed_at: new Date().toISOString(),
      })
      .eq('id', courierId);
    if (error) throw error;

    // Copie métadonnée "version signée" si signature active
    if (actor.hasActiveSignature && existing.documents[0]) {
      const orig = existing.documents[0];
      await this.client.from('courier_documents').insert({
        courier_id: courierId,
        title: `Signé — ${orig.title}`,
        category: 'VERSION_SIGNEE',
        file_name: `SIGNE_${orig.fileName}`,
        file_size: orig.fileSize,
        mime_type: orig.mimeType,
        storage_path: `pending/${courierId}/SIGNE_${orig.fileName}`,
        version: orig.version + 1,
        signed_by: isUuid(actor.id) ? actor.id : null,
        signed_at: new Date().toISOString(),
        uploaded_by: isUuid(actor.id) ? actor.id : null,
      });
    }

    await this.client.from('audit_logs').insert({
      actor_id: isUuid(actor.id) ? actor.id : null,
      actor_name: actor.fullName,
      actor_role: actor.roleCode,
      action: 'OUTGOING_COURIER_DISPATCHED',
      resource_type: 'Courier',
      resource_id: courierId,
      details: `Expédition du sortant ${existing.internalNumber}`,
    });

    return (await this.getCourierById(courierId))!;
  }

  private async mapCourierWithDocs(
    row: CourierRow & { courier_documents?: DocumentRow[] | null }
  ): Promise<Courier> {
    const docs = row.courier_documents ?? [];
    const mappedDocs = await Promise.all(docs.map((d) => this.mapDocument(d)));
    const base = mapCourierRow(row, mappedDocs);

     
    const db = this.client as any;
    const { data: decisions } = await db
      .from('decisions')
      .select('*, decision_instructions(instruction_code)')
      .eq('courier_id', row.id)
      .order('created_at', { ascending: false });

    const { data: assignments } = await db
      .from('assignments')
      .select('*')
      .eq('courier_id', row.id)
      .order('assigned_at', { ascending: false });

    const assignmentIds = (assignments ?? []).map((assignment: { id: string }) => assignment.id);
    const { data: instructionActions } = assignmentIds.length
      ? await db.from('assignment_instruction_actions').select('*').in('assignment_id', assignmentIds)
      : { data: [] };

    base.decisions = (decisions ?? []).map(
      (d: Record<string, unknown> & { decision_instructions?: Array<{ instruction_code: string }> }) => ({
        id: String(d.id),
        courierId: String(d.courier_id),
        reviewedBy: String(d.reviewed_by ?? ''),
        reviewerRole: String(d.reviewer_role ?? ''),
        decisionType: d.decision_type as Courier['decisions'][0]['decisionType'],
        instructions: (d.decision_instructions ?? []).map((i) => i.instruction_code) as Courier['decisions'][0]['instructions'],
        assignedUnitIds: [],
        priority: d.priority as Courier['priority'],
        deadline: d.deadline ? String(d.deadline) : undefined,
        observationDfm: d.observation_dfm ? String(d.observation_dfm) : undefined,
        rejectionReason: d.rejection_reason ? String(d.rejection_reason) : undefined,
        createdAt: String(d.created_at),
      })
    );

    // Enrich assignedUnitIds from assignments linked to latest decision
    if (base.decisions[0] && assignments) {
      base.decisions[0].assignedUnitIds = (assignments as Array<{ decision_id: string; unit_id: string }>)
        .filter((a) => a.decision_id === base.decisions[0].id)
        .map((a) => a.unit_id);
    }

    base.assignments = (assignments ?? []).map((a: Record<string, unknown>) => ({
      id: String(a.id),
      courierId: String(a.courier_id),
      decisionId: String(a.decision_id ?? ''),
      unitId: String(a.unit_id),
      assignedUserId: a.assigned_user_id ? String(a.assigned_user_id) : undefined,
      isMainRecipient: Boolean(a.is_main_recipient),
      status: a.status as Courier['assignments'][0]['status'],
      assignedAt: String(a.assigned_at),
      acknowledgedAt: a.acknowledged_at ? String(a.acknowledged_at) : undefined,
      acknowledgedBy: a.acknowledged_by ? String(a.acknowledged_by) : undefined,
      completedAt: a.completed_at ? String(a.completed_at) : undefined,
      rejectionReason: a.rejection_reason ? String(a.rejection_reason) : undefined,
      notes: a.notes ? String(a.notes) : undefined,
      instructionActions: (instructionActions ?? [])
        .filter((action: { assignment_id: string }) => action.assignment_id === a.id)
        .map((action: Record<string, unknown>) => ({
          id: String(action.id), instructionCode: String(action.instruction_code) as NonNullable<Assignment['instructionActions']>[number]['instructionCode'],
          actionLabel: String(action.action_label), requiresReport: Boolean(action.requires_report),
          status: action.status as NonNullable<Assignment['instructionActions']>[number]['status'], result: action.result ? String(action.result) : undefined,
          completedAt: action.completed_at ? String(action.completed_at) : undefined,
        })),
    }));

    return base;
  }

  /**
   * Hydrate une liste entière en lots. Contrairement au détail, aucune URL
   * Storage signée n'est créée : les pièces restent des métadonnées.
   */
  private async mapCourierListRows(
    rows: Array<CourierRow & { courier_documents?: DocumentRow[] | null }>
  ): Promise<Courier[]> {
    if (rows.length === 0) return [];
    const db = this.client as any;
    const courierIds = rows.map((row) => row.id);
    const [{ data: decisions, error: decisionsError }, { data: assignments, error: assignmentsError }] =
      await Promise.all([
        db.from('decisions').select('*, decision_instructions(instruction_code)').in('courier_id', courierIds).order('created_at', { ascending: false }),
        db.from('assignments').select('*').in('courier_id', courierIds).order('assigned_at', { ascending: false }),
      ]);
    if (decisionsError) throw decisionsError;
    if (assignmentsError) throw assignmentsError;

    const assignmentIds = (assignments ?? []).map((assignment: { id: string }) => assignment.id);
    const { data: instructionActions, error: actionsError } = assignmentIds.length
      ? await db.from('assignment_instruction_actions').select('*').in('assignment_id', assignmentIds)
      : { data: [], error: null };
    if (actionsError) throw actionsError;

    return rows.map((row) => {
      const documents: CourierDocument[] = (row.courier_documents ?? []).map((document) => ({
        id: document.id, courierId: document.courier_id, title: document.title,
        category: document.category as CourierDocument['category'], fileName: document.file_name,
        fileSize: Number(document.file_size ?? 0), mimeType: document.mime_type,
        fileUrl: '', version: document.version, signedBy: document.signed_by ?? undefined,
        signedAt: document.signed_at ?? undefined, hash: document.content_hash ?? undefined,
        uploadedAt: document.uploaded_at,
      }));
      const courier = mapCourierRow(row, documents);
      courier.decisions = (decisions ?? []).filter((decision: { courier_id: string }) => decision.courier_id === row.id).map((decision: any) => ({
        id: String(decision.id), courierId: String(decision.courier_id), reviewedBy: String(decision.reviewed_by ?? ''),
        reviewerRole: String(decision.reviewer_role ?? ''), decisionType: decision.decision_type,
        instructions: (decision.decision_instructions ?? []).map((item: { instruction_code: string }) => item.instruction_code),
        assignedUnitIds: (assignments ?? []).filter((assignment: any) => assignment.decision_id === decision.id).map((assignment: any) => assignment.unit_id),
        priority: decision.priority, deadline: decision.deadline ?? undefined,
        observationDfm: decision.observation_dfm ?? undefined, rejectionReason: decision.rejection_reason ?? undefined,
        createdAt: String(decision.created_at),
      }));
      courier.assignments = (assignments ?? []).filter((assignment: { courier_id: string }) => assignment.courier_id === row.id).map((assignment: any) => ({
        id: String(assignment.id), courierId: String(assignment.courier_id), decisionId: String(assignment.decision_id ?? ''),
        unitId: String(assignment.unit_id), assignedUserId: assignment.assigned_user_id ?? undefined,
        isMainRecipient: Boolean(assignment.is_main_recipient), status: assignment.status,
        assignedAt: String(assignment.assigned_at), acknowledgedAt: assignment.acknowledged_at ?? undefined,
        acknowledgedBy: assignment.acknowledged_by ?? undefined, completedAt: assignment.completed_at ?? undefined,
        rejectionReason: assignment.rejection_reason ?? undefined, notes: assignment.notes ?? undefined,
        instructionActions: (instructionActions ?? []).filter((action: any) => action.assignment_id === assignment.id).map((action: any) => ({
          id: String(action.id), instructionCode: action.instruction_code, actionLabel: String(action.action_label),
          requiresReport: Boolean(action.requires_report), status: action.status,
          result: action.result ?? undefined, completedAt: action.completed_at ?? undefined,
        })),
      }));
      return courier;
    });
  }

  private async mapDocument(row: DocumentRow): Promise<CourierDocument> {
    let fileUrl = '#';
    if (row.storage_path && !row.storage_path.startsWith('pending/')) {
      let signed = await this.client.storage
        .from('outgoing-documents')
        .createSignedUrl(row.storage_path, 60 * 60);
      if (!signed.data?.signedUrl) {
        signed = await this.client.storage
          .from('incoming-documents')
          .createSignedUrl(row.storage_path, 60 * 60);
      }
      if (signed.data?.signedUrl) fileUrl = signed.data.signedUrl;
    }

    return {
      id: row.id,
      courierId: row.courier_id,
      title: row.title,
      category: row.category as CourierDocument['category'],
      fileName: row.file_name,
      fileSize: Number(row.file_size ?? 0),
      mimeType: row.mime_type,
      fileUrl,
      version: row.version,
      signedBy: row.signed_by ?? undefined,
      signedAt: row.signed_at ?? undefined,
      hash: row.content_hash ?? undefined,
      uploadedAt: row.uploaded_at,
    };
  }
}

function mapCourierRow(row: CourierRow, documents: CourierDocument[]): Courier {
  return {
    id: row.id,
    direction: row.direction,
    internalNumber: row.internal_number,
    externalReference: row.external_reference ?? undefined,
    receptionDate: row.reception_date ?? '',
    documentDate: row.document_date ?? '',
    sender: row.sender ?? '',
    recipientExternal: row.recipient_external ?? undefined,
    subject: row.subject,
    description: row.description ?? undefined,
    courierType: row.courier_type,
    priority: row.priority,
    confidentiality: row.confidentiality,
    status: row.status as Courier['status'],
    registeredBy: row.registered_by ?? '',
    originUnitId: row.origin_unit_id ?? '',
    currentStep: row.current_step ?? '',
    deadline: row.deadline ?? undefined,
    documents,
    decisions: [],
    assignments: [],
    linkedCourierId: row.linked_courier_id ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    closedAt: row.closed_at ?? undefined,
  };
}

function mapCourierListRow(row: Record<string, unknown>): CourierListItem {
  return {
    id: String(row.id),
    direction: row.direction as CourierListItem['direction'],
    internalNumber: String(row.internal_number),
    externalReference: row.external_reference ? String(row.external_reference) : undefined,
    receptionDate: row.reception_date ? String(row.reception_date) : '',
    documentDate: row.document_date ? String(row.document_date) : '',
    sender: row.sender ? String(row.sender) : '',
    recipientExternal: row.recipient_external ? String(row.recipient_external) : undefined,
    subject: String(row.subject),
    courierType: String(row.courier_type),
    priority: row.priority as CourierListItem['priority'],
    confidentiality: row.confidentiality as CourierListItem['confidentiality'],
    status: row.status as CourierListItem['status'],
    registeredBy: row.registered_by ? String(row.registered_by) : '',
    originUnitId: row.origin_unit_id ? String(row.origin_unit_id) : '',
    currentStep: String(row.current_step ?? ''),
    deadline: row.deadline ? String(row.deadline) : undefined,
    closedAt: row.closed_at ? String(row.closed_at) : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}
