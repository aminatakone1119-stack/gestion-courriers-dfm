import type { Assignment, Courier, CourierStatus, Decision, DirectionType, PriorityLevel } from '@/lib/types';

export type CourierTrackingDirection = DirectionType | 'ALL';
export type CourierDeadlineState = 'ALL' | 'NONE' | 'UPCOMING' | 'TODAY' | 'OVERDUE';
export type CourierTrackingSort = 'RECENT' | 'OLDEST' | 'DEADLINE' | 'PRIORITY' | 'LAST_ACTIVITY';

export type CourierTrackingFilters = {
  page?: number;
  pageSize?: number;
  search?: string;
  direction?: CourierTrackingDirection;
  status?: CourierStatus | 'ALL';
  unitId?: string;
  priority?: PriorityLevel | 'ALL';
  deadlineState?: CourierDeadlineState;
  sort?: CourierTrackingSort;
};

export type CourierTrackingListItem = {
  id: string;
  internalNumber: string;
  subject: string;
  sender: string;
  recipient?: string;
  direction: DirectionType;
  status: CourierStatus;
  priority: PriorityLevel;
  currentUnitId?: string;
  currentUnitLabel?: string;
  assignmentStatus?: Assignment['status'];
  currentStage: string;
  currentResponsibility: string;
  receivedAt: string;
  createdAt: string;
  deadline?: string;
  daysLate: number;
  lastActivityAt: string;
};

export type CourierTrackingResponse = {
  items: CourierTrackingListItem[];
  total: number;
  page: number;
  pageSize: number;
  stats: { active: number; pendingReview: number; overdue: number; pendingSignature: number; completed: number; registered: number; transmitted: number; inProcessing: number };
};

export function latestAssignment(assignments: Assignment[]): Assignment | undefined {
  return [...assignments].sort((a, b) =>
    (b.completedAt ?? b.acknowledgedAt ?? b.assignedAt).localeCompare(a.completedAt ?? a.acknowledgedAt ?? a.assignedAt)
  )[0];
}

export function currentAssignment(assignments: Assignment[]): Assignment | undefined {
  const active = assignments.filter((assignment) => ['ASSIGNEE', 'RECUE', 'EN_COURS'].includes(assignment.status));
  return latestAssignment(active.length ? active : assignments);
}

export function latestDecision(decisions: Decision[]): Decision | undefined {
  return [...decisions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

export function deriveCourierTrackingState(input: {
  direction: DirectionType;
  status: CourierStatus;
  currentStep?: string;
  assignmentStatus?: Assignment['status'];
  currentUnitLabel?: string;
  deadline?: string;
  lastActivityAt?: string;
  updatedAt: string;
}) {
  const incoming: Partial<Record<CourierStatus, string>> = {
    BROUILLON: 'Brouillon', ENREGISTRE: 'Enregistré au Secrétariat', A_EXAMINER: 'À examiner par la Direction',
    IMPUTE: 'Imputé aux unités', EN_TRAITEMENT: 'En traitement', RETOUR_SECRETARIAT: 'Retour au Secrétariat',
    TERMINE: 'Traitement terminé', REJETE: 'Rejeté / classé', ARCHIVE: 'Archivé',
  };
  const outgoing: Partial<Record<CourierStatus, string>> = {
    BROUILLON: 'Brouillon sortant', ENREGISTRE: 'Enregistré au Secrétariat', EN_ATTENTE_SIGNATURE: 'En attente de signature',
    PRET_EXPEDITION: 'Prêt à expédier', TRANSMIS_UNITES: 'Transmis aux unités', RETOUR_SECRETARIAT: 'À corriger au Secrétariat',
    TERMINE: 'Expédié / terminé', REJETE: 'Rejeté', ARCHIVE: 'Archivé',
  };
  let currentStage = (input.direction === 'ENTRANT' ? incoming : outgoing)[input.status] ?? input.currentStep ?? input.status;
  if (input.assignmentStatus === 'ASSIGNEE') currentStage = 'Affecté — en attente de réception';
  if (input.assignmentStatus === 'RECUE') currentStage = 'Reçu par l’unité';
  if (input.assignmentStatus === 'EN_COURS') currentStage = 'En traitement';
  if (input.assignmentStatus === 'TERMINEE' && input.status !== 'ARCHIVE') currentStage = 'Traitement terminé par l’unité';
  const today = new Date().toISOString().slice(0, 10);
  const daysLate = input.deadline && input.deadline < today
    ? Math.max(1, Math.floor((new Date(`${today}T00:00:00Z`).getTime() - new Date(`${input.deadline}T00:00:00Z`).getTime()) / 86_400_000))
    : 0;
  return {
    currentStage,
    currentResponsibility: input.currentUnitLabel ?? (input.direction === 'SORTANT' && input.status === 'EN_ATTENTE_SIGNATURE' ? 'Directrice' : 'DFM / Secrétariat'),
    daysLate,
    lastActivityAt: input.lastActivityAt ?? input.updatedAt,
  };
}

export function trackingItemFromCourier(courier: Courier, unitLabel?: string): CourierTrackingListItem {
  const assignment = currentAssignment(courier.assignments);
  const state = deriveCourierTrackingState({ direction: courier.direction, status: courier.status, currentStep: courier.currentStep,
    assignmentStatus: assignment?.status, currentUnitLabel: unitLabel, deadline: courier.deadline,
    lastActivityAt: assignment?.completedAt ?? assignment?.acknowledgedAt ?? assignment?.assignedAt, updatedAt: courier.updatedAt });
  return { id: courier.id, internalNumber: courier.internalNumber, subject: courier.subject, sender: courier.sender,
    recipient: courier.recipientExternal, direction: courier.direction, status: courier.status, priority: courier.priority,
    currentUnitId: assignment?.unitId, currentUnitLabel: unitLabel, assignmentStatus: assignment?.status,
    receivedAt: courier.receptionDate || courier.createdAt,
    createdAt: courier.createdAt, deadline: courier.deadline, ...state };
}
