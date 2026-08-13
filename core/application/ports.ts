import type {
  Assignment,
  Courier,
  Decision,
  FicheInstructionCode,
  PriorityLevel,
  UserProfile,
} from '@/lib/types';

export type RegisterIncomingInput = {
  sender: string;
  externalReference?: string;
  receptionDate: string;
  documentDate: string;
  subject: string;
  description?: string;
  courierType: string;
  priority: PriorityLevel;
  confidentiality: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
  fileName?: string;
};

export type RegisterOutgoingInput = {
  recipientExternal: string;
  subject: string;
  description?: string;
  linkedCourierId?: string;
  documentDate?: string;
  courierType?: string;
  priority?: PriorityLevel;
  confidentiality?: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
  fileName?: string;
};

export type UpdateOutgoingInput = {
  recipientExternal?: string;
  subject?: string;
  documentDate?: string;
  description?: string;
  linkedCourierId?: string | null;
  priority?: PriorityLevel;
};

export type RecordDecisionInput = {
  decisionType: Decision['decisionType'];
  instructions: FicheInstructionCode[];
  assignedUnitIds: string[];
  priority: PriorityLevel;
  deadline?: string;
  observationDfm?: string;
  rejectionReason?: string;
  applySignature?: boolean;
};

/** Port domaine — indépendant de localStorage / Supabase (SOLID D). */
export interface CourierRepository {
  listCouriers(): Promise<Courier[]>;
  getCourierById(id: string): Promise<Courier | null>;
  registerIncoming(actor: UserProfile, data: RegisterIncomingInput): Promise<Courier>;
  submitToReview(actor: UserProfile, courierId: string): Promise<Courier>;
  recordDecision(actor: UserProfile, courierId: string, data: RecordDecisionInput): Promise<Courier>;
  acknowledgeAssignment(
    actor: UserProfile,
    assignmentId: string,
    status: Extract<Assignment['status'], 'RECUE' | 'EN_COURS' | 'REJETEE_ERREUR'>,
    notes?: string
  ): Promise<Courier>;
  completeAssignment(
    actor: UserProfile,
    assignmentId: string,
    notes: string,
    attachmentName?: string
  ): Promise<Courier>;
  listOutgoingCouriers(): Promise<Courier[]>;
  registerOutgoing(actor: UserProfile, data: RegisterOutgoingInput): Promise<Courier>;
  updateOutgoing(actor: UserProfile, courierId: string, data: UpdateOutgoingInput): Promise<Courier>;
  dispatchOutgoing(actor: UserProfile, courierId: string): Promise<Courier>;
}

export type DataBackendMode = 'mock' | 'supabase';
