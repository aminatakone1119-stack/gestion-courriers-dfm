// Domain Types for DFM Courrier

export type DirectionType = 'ENTRANT' | 'SORTANT';

export type CourierStatus = 
  | 'BROUILLON'
  | 'ENREGISTRE'
  | 'A_EXAMINER'
  | 'IMPUTE'
  | 'EN_TRAITEMENT'
  | 'RETOUR_SECRETARIAT'
  | 'EN_ATTENTE_SIGNATURE'
  | 'PRET_EXPEDITION'
  | 'TRANSMIS_UNITES'
  | 'TERMINE'
  | 'REJETE'
  | 'ARCHIVE';

export type PriorityLevel = 'NORMALE' | 'URGENTE' | 'TRES_URGENTE';

export type ScopeType = 'OWN' | 'ASSIGNED' | 'UNIT' | 'UNIT_TREE' | 'ORGANIZATION' | 'SPECIFIC';

export type PermissionEffect = 'ALLOW' | 'DENY';

export interface Permission {
  code: string;
  domain: string;
  action: string;
  description: string;
}

export interface UserPermission {
  permissionCode: string;
  effect: PermissionEffect;
  scope: ScopeType;
  grantedBy?: string;
  reason?: string;
}

export interface Role {
  id: string;
  code: string;
  label: string;
  permissions: string[];
}

export interface OrganizationalUnit {
  id: string;
  code: string;
  name: string;
  type: 'DIRECTION' | 'DIVISION' | 'SECTION' | 'REGIE' | 'SECRETARIAT' | 'CENTRE';
  parentId?: string;
  headUserId?: string;
  active: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  roleCode: string;
  unitId: string;
  phone?: string;
  title?: string;
  avatarUrl?: string;
  active: boolean;
  signatureUrl?: string;
  hasActiveSignature?: boolean;
  directPermissions: UserPermission[];
}

export interface CourierDocument {
  id: string;
  courierId: string;
  title: string;
  category: 'ORIGINAL' | 'PIECE_JOINTE' | 'REPONSE' | 'PROGRAMME_STAGE' | 'VERSION_SIGNEE' | 'PREUVE';
  fileName: string;
  fileSize: number;
  mimeType: string;
  fileUrl: string;
  version: number;
  signedBy?: string;
  signedAt?: string;
  hash?: string;
  uploadedAt: string;
}

// Instructions from the official "Fiche de Traitement" paper
export type FicheInstructionCode = 
  | 'MEN_PARLER'
  | 'POUR_ELEMENT_REPONSE'
  | 'DISPOSITION_A_PRENDRE'
  | 'A_DIFFUSER'
  | 'POUR_ATTRIBUTION'
  | 'A_REMETTRE_A_L_INTERESSE'
  | 'URGENT'
  | 'POUR_INFORMATION'
  | 'POUR_EXPLOITATION'
  | 'A_SUIVRE'
  | 'POUR_RENDRE_COMPTE'
  | 'ME_RAPPELER'
  | 'A_CLASSER'
  | 'A_CORRIGER'
  | 'ETUDE'
  | 'SYNTHESE';

export interface FicheInstruction {
  code: FicheInstructionCode;
  label: string;
  category: 'PRIORITE' | 'TASK' | 'INFORMATION' | 'CLOSURE' | 'REMINDER';
}

export interface Decision {
  id: string;
  courierId: string;
  reviewedBy: string; // User ID
  reviewerRole: string;
  decisionType: 'APPROUVE' | 'REJETE' | 'IMPUTE' | 'VISER_SIGNER' | 'CORRECTION_REQUISE' | 'CLASSER_DIRECTEMENT';
  instructions: FicheInstructionCode[];
  assignedUnitIds: string[];
  priority: PriorityLevel;
  deadline?: string;
  observationDfm?: string;
  rejectionReason?: string;
  createdAt: string;
}

export interface Assignment {
  id: string;
  courierId: string;
  decisionId: string;
  unitId: string;
  assignedUserId?: string;
  isMainRecipient: boolean;
  status: 'ASSIGNEE' | 'RECUE' | 'EN_COURS' | 'TERMINEE' | 'REJETEE_ERREUR';
  assignedAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  completedAt?: string;
  rejectionReason?: string;
  notes?: string;
  instructionActions?: InstructionAction[];
}

export interface InstructionAction {
  id: string;
  instructionCode: FicheInstructionCode;
  actionLabel: string;
  requiresReport: boolean;
  status: 'A_FAIRE' | 'VU' | 'EXECUTEE';
  result?: string;
  completedAt?: string;
}

export interface Courier {
  id: string;
  direction: DirectionType;
  internalNumber: string; // e.g. "N°2026-E0001/DFM-MTFPDS" or "N°2026-0001/DFM-MTFPDS"
  externalReference?: string; // Expéditeur ref e.g. "N° 104/MTFPDS-SG"
  receptionDate: string; // YYYY-MM-DD
  documentDate: string; // YYYY-MM-DD
  sender: string;
  recipientExternal?: string;
  subject: string;
  description?: string;
  courierType: string; // e.g. "Demande de stage", "Note de service", "Facture", "Courrier général"
  priority: PriorityLevel;
  confidentiality: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
  status: CourierStatus;
  registeredBy: string; // User ID
  originUnitId: string;
  currentStep: string;
  deadline?: string;
  workflowId?: string;
  workflowVersion?: number;
  documents: CourierDocument[];
  decisions: Decision[];
  assignments: Assignment[];
  linkedCourierId?: string; // e.g. Outgoing response linked to incoming mail
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
}

/** Représentation légère destinée aux listes et tableaux de bord. */
export interface CourierListItem {
  id: string;
  direction: DirectionType;
  internalNumber: string;
  externalReference?: string;
  receptionDate: string;
  documentDate: string;
  sender: string;
  recipientExternal?: string;
  subject: string;
  courierType: string;
  priority: PriorityLevel;
  confidentiality: Courier['confidentiality'];
  status: CourierStatus;
  registeredBy: string;
  originUnitId: string;
  currentStep: string;
  deadline?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type CourierListFilters = {
  page?: number;
  pageSize?: 20 | 30 | 50;
  search?: string;
  direction?: DirectionType;
  status?: CourierStatus | 'ALL';
  priority?: PriorityLevel | 'ALL';
  dateFrom?: string;
  dateTo?: string;
  archived?: boolean;
  assignedUnitId?: string;
  assignedUserId?: string;
};

export type PaginatedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export function toCourierListItem(courier: Courier): CourierListItem {
  return {
    id: courier.id, direction: courier.direction, internalNumber: courier.internalNumber,
    externalReference: courier.externalReference, receptionDate: courier.receptionDate,
    documentDate: courier.documentDate, sender: courier.sender,
    recipientExternal: courier.recipientExternal, subject: courier.subject,
    courierType: courier.courierType, priority: courier.priority,
    confidentiality: courier.confidentiality, status: courier.status,
    registeredBy: courier.registeredBy, originUnitId: courier.originUnitId,
    currentStep: courier.currentStep, deadline: courier.deadline, closedAt: courier.closedAt,
    createdAt: courier.createdAt, updatedAt: courier.updatedAt,
  };
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: string;
  action: string; // e.g. 'COURIER_REGISTERED', 'DECISION_MADE', 'DOCUMENT_SIGNED'
  resourceType: string;
  resourceId: string;
  details: string;
  timestamp: string;
  ipAddress?: string;
}

export interface DocumentTypeConfig {
  id: string;
  name: string;
  code: string;
  defaultPriority: PriorityLevel;
  requiredDocuments: string[];
  defaultWorkflowName: string;
  defaultInstructions: FicheInstructionCode[];
  defaultUnits: string[];
  active: boolean;
}
