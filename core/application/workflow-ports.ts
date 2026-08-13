import type { FicheInstructionCode, PriorityLevel, UserProfile } from '@/lib/types';

export type WorkflowStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type WorkflowStepType =
  | 'REGISTRATION'
  | 'REVIEW'
  | 'DECISION'
  | 'SIGNATURE'
  | 'ASSIGNMENT'
  | 'ACKNOWLEDGEMENT'
  | 'TASK'
  | 'DOCUMENT_GENERATION'
  | 'VALIDATION'
  | 'DISPATCH'
  | 'WAIT'
  | 'NOTIFICATION'
  | 'CLOSURE'
  | 'ARCHIVE';

export type WorkflowSideEffect =
  | 'RECORD_DECISION'
  | 'CREATE_ASSIGNMENTS'
  | 'APPLY_SIGNATURE'
  | 'UPDATE_ASSIGNMENT'
  | 'COMPLETE_ASSIGNMENT';

export type WorkflowStep = {
  id: string;
  templateId: string;
  code: string;
  label: string;
  stepType: WorkflowStepType;
  roleHint?: string;
  sortOrder: number;
  mapsToStatus?: string;
  isInitial: boolean;
  isTerminal: boolean;
  config: Record<string, unknown>;
};

export type WorkflowTransition = {
  id: string;
  templateId: string;
  fromStepId: string;
  toStepId: string;
  actionCode: string;
  label: string;
  requiredPermission?: string;
  requiresReason: boolean;
  sideEffects: WorkflowSideEffect[];
  sortOrder: number;
};

export type WorkflowTemplate = {
  id: string;
  code: string;
  name: string;
  description?: string;
  version: number;
  status: WorkflowStatus;
  direction?: 'ENTRANT' | 'SORTANT';
  publishedAt?: string;
  steps: WorkflowStep[];
  transitions: WorkflowTransition[];
};

export type WorkflowInstance = {
  id: string;
  courierId: string;
  templateId: string;
  templateVersion: number;
  currentStepId: string;
  state: 'ACTIVE' | 'COMPLETED' | 'ERROR' | 'CANCELLED';
  startedAt: string;
  completedAt?: string;
  lastError?: string;
};

export type TransitionPayload = {
  reason?: string;
  /** Motif conservé lorsqu'une directrice rejette un courrier. */
  rejectionReason?: string;
  decisionType?:
    | 'APPROUVE'
    | 'REJETE'
    | 'IMPUTE'
    | 'VISER_SIGNER'
    | 'CORRECTION_REQUISE'
    | 'CLASSER_DIRECTEMENT';
  instructions?: FicheInstructionCode[];
  assignedUnitIds?: string[];
  priority?: PriorityLevel;
  deadline?: string;
  observationDfm?: string;
  assignmentId?: string;
  assignmentStatus?: 'RECUE' | 'EN_COURS' | 'REJETEE_ERREUR';
  notes?: string;
  attachmentName?: string;
  attachmentPath?: string;
  attachmentSize?: number;
  attachmentMimeType?: string;
  applySignature?: boolean;
};

export type AvailableTransition = WorkflowTransition & {
  toStep?: WorkflowStep;
  allowed: boolean;
};

export interface WorkflowRepository {
  getPublishedByCode(code: string): Promise<WorkflowTemplate | null>;
  getTemplateById(id: string): Promise<WorkflowTemplate | null>;
  listTemplates(): Promise<WorkflowTemplate[]>;
  getInstanceByCourierId(courierId: string): Promise<WorkflowInstance | null>;
  startInstance(courierId: string, template: WorkflowTemplate): Promise<WorkflowInstance>;
  listAvailableTransitions(
    courierId: string,
    actor: UserProfile
  ): Promise<AvailableTransition[]>;
  applyTransition(
    actor: UserProfile,
    courierId: string,
    actionCode: string,
    payload?: TransitionPayload
  ): Promise<{ courierId: string; toStep: WorkflowStep }>;
  createDraft(input: {
    code: string;
    name: string;
    description?: string;
    actorId?: string;
  }): Promise<WorkflowTemplate>;
  updateDraftMeta(
    templateId: string,
    data: { name?: string; description?: string }
  ): Promise<WorkflowTemplate>;
  upsertStep(
    templateId: string,
    step: Omit<WorkflowStep, 'id' | 'templateId'> & { id?: string }
  ): Promise<WorkflowStep>;
  deleteStep(stepId: string): Promise<void>;
  upsertTransition(
    templateId: string,
    transition: Omit<WorkflowTransition, 'id' | 'templateId'> & { id?: string }
  ): Promise<WorkflowTransition>;
  deleteTransition(transitionId: string): Promise<void>;
  publishTemplate(templateId: string, actorId?: string): Promise<WorkflowTemplate>;
  archiveTemplate(templateId: string): Promise<WorkflowTemplate>;
  duplicateAsNewVersion(templateId: string): Promise<WorkflowTemplate>;
}
