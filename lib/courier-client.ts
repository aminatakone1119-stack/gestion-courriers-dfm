'use client';

import {
  findDuplicateCourierAction,
  getCourierByIdAction,
  listCourierTypesAction,
  listCouriersToReviewAction,
  listIncomingCouriersAction,
  listOutgoingCouriersAction,
  peekNextInternalNumberAction,
  registerIncomingCourierAction,
  registerOutgoingCourierAction,
  updateOutgoingCourierAction,
  updateIncomingCourierAction,
  deleteIncomingCourierAction,
  takeAssignmentInChargeAction,
  completeInstructionAction,
  dispatchOutgoingCourierAction,
  signOutgoingCourierAction,
  submitCourierToReviewAction,
} from '@/app/actions/couriers';
import {
  approveDirectorCourierAction,
  completeAssignmentWithAttachmentAction,
  recordDirectorDecisionAction,
  applyWorkflowTransitionAction,
} from '@/app/actions/workflows';
import type { RecordDecisionInput } from '@/core/application/ports';
import { isSupabaseDataMode } from '@/lib/data-mode';
import { DfmStore } from '@/lib/mock-store';
import { filterIncomingCouriersForActor } from '@/lib/courier-visibility';
import { emitDataChanged } from '@/lib/notify-bus';
import type { Courier, PriorityLevel } from '@/lib/types';

/**
 * Les confirmations d'une action effectuée dans son propre menu ne doivent
 * pas alimenter le centre de notifications. Les notifications persistantes
 * sont créées côté serveur uniquement pour le compte destinataire.
 */
function emitAppNotification(_payload: unknown): void {}

export type RegisterIncomingForm = {
  sender: string;
  externalReference?: string;
  receptionDate: string;
  documentDate: string;
  subject: string;
  courierType: string;
  priority: PriorityLevel;
  confidentiality: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
  file?: File | null;
  fileName?: string;
  confirmedDuplicate?: boolean;
};

/** Liste des courriers entrants (Supabase ou mock local). */
export async function listIncomingCouriers(): Promise<Courier[]> {
  if (isSupabaseDataMode()) {
    const result = await listIncomingCouriersAction();
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  return filterIncomingCouriersForActor(
    DfmStore.getCurrentUser(),
    DfmStore.getCouriers().filter((c) => c.direction === 'ENTRANT')
  );
}

export async function listCouriersToReview(): Promise<Courier[]> {
  if (isSupabaseDataMode()) {
    const result = await listCouriersToReviewAction();
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  return filterIncomingCouriersForActor(
    DfmStore.getCurrentUser(),
    DfmStore.getCouriers().filter((c) => c.status === 'A_EXAMINER')
  );
}

export async function getCourierById(id: string): Promise<Courier | null> {
  if (isSupabaseDataMode()) {
    const result = await getCourierByIdAction(id);
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  const courier = DfmStore.getCourierById(id) ?? null;
  if (courier?.direction === 'ENTRANT' && !filterIncomingCouriersForActor(DfmStore.getCurrentUser(), [courier]).length) {
    throw new Error('Ce courrier ne vous est pas adressé.');
  }
  return courier;
}

export async function listCourierTypes(): Promise<string[]> {
  if (isSupabaseDataMode()) {
    const result = await listCourierTypesAction();
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  return DfmStore.getCourierTypes();
}

export async function peekNextInternalNumber(): Promise<string> {
  if (isSupabaseDataMode()) {
    const result = await peekNextInternalNumberAction();
    if (!result.ok) return 'Attribué à l’enregistrement';
    return result.data;
  }
  return DfmStore.generateInternalNumber();
}

export async function findDuplicateCourier(
  sender: string,
  externalReference?: string,
  subject?: string
): Promise<Courier | undefined> {
  if (isSupabaseDataMode()) {
    const result = await findDuplicateCourierAction({ sender, externalReference, subject });
    if (!result.ok) return undefined;
    return result.data ?? undefined;
  }
  return DfmStore.checkForDuplicate(sender, externalReference ?? '', subject ?? '');
}

export async function registerIncomingCourier(data: RegisterIncomingForm): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const fd = new FormData();
    fd.set('sender', data.sender);
    fd.set('externalReference', data.externalReference ?? '');
    fd.set('receptionDate', data.receptionDate);
    fd.set('documentDate', data.documentDate);
    fd.set('subject', data.subject);
    fd.set('courierType', data.courierType);
    fd.set('priority', data.priority);
    fd.set('confidentiality', data.confidentiality);
    fd.set('confirmedDuplicate', data.confirmedDuplicate ? '1' : '0');
    if (data.file) {
      fd.set('file', data.file);
    } else if (data.fileName) {
      fd.set('fileName', data.fileName);
    }

    const result = await registerIncomingCourierAction(fd);
    if (!result.ok) throw new Error(result.error);

    emitAppNotification({
      title: 'Courrier enregistré',
      message: `N° ${result.data.internalNumber} — ${result.data.subject}`,
      tone: 'success',
      href: '/courriers-entrants',
    });
    emitDataChanged();
    return result.data;
  }

  return DfmStore.registerIncomingCourier({
    sender: data.sender,
    externalReference: data.externalReference,
    receptionDate: data.receptionDate,
    documentDate: data.documentDate,
    subject: data.subject,
    courierType: data.courierType,
    priority: data.priority,
    confidentiality: data.confidentiality,
    fileName: data.file?.name ?? data.fileName,
  });
}

export async function submitCourierToReview(courierId: string): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const result = await submitCourierToReviewAction(courierId);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: result.data.direction === 'SORTANT' ? 'Courrier sortant transmis' : 'Courrier transmis',
      message: result.data.direction === 'SORTANT'
        ? `${result.data.internalNumber} est en attente de signature de la Directrice`
        : `${result.data.internalNumber} est soumis à la Directrice`,
      tone: 'info',
      href: result.data.direction === 'SORTANT' ? '/courriers-sortants' : '/courriers-entrants',
    });
    emitDataChanged();
    return result.data;
  }
  return DfmStore.submitToDirectrice(courierId);
}

export async function recordDirectorDecision(
  courierId: string,
  data: RecordDecisionInput
): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const result = await recordDirectorDecisionAction(courierId, data);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: 'Décision enregistrée',
      message: `${result.data.internalNumber} — ${data.decisionType}`,
      tone: 'success',
      href: '/a-examiner',
    });
    emitDataChanged();
    return result.data;
  }
  return DfmStore.recordDecision(courierId, data);
}

export async function updateIncomingCourier(courierId: string, input: {
  sender: string; externalReference?: string; receptionDate: string; documentDate: string;
  subject: string; courierType: string; priority: PriorityLevel;
  confidentiality: 'PUBLIC' | 'RESTREINT' | 'CONFIDENTIEL';
}): Promise<Courier> {
  if (!isSupabaseDataMode()) throw new Error('La modification est disponible avec le backend Supabase.');
  const result = await updateIncomingCourierAction(courierId, input);
  if (!result.ok) throw new Error(result.error);
  emitDataChanged();
  return result.data;
}

export async function deleteIncomingCourier(courierId: string): Promise<void> {
  if (!isSupabaseDataMode()) throw new Error('La suppression est disponible avec le backend Supabase.');
  const result = await deleteIncomingCourierAction(courierId);
  if (!result.ok) throw new Error(result.error);
  emitAppNotification({ title: 'Courrier supprimé', message: 'Le courrier a été retiré du registre.', tone: 'success', href: '/courriers-entrants' });
  emitDataChanged();
}

export async function approveDirectorCourier(courierId: string): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const result = await approveDirectorCourierAction(courierId);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: 'Courrier approuvé',
      message: `${result.data.internalNumber} a été approuvé.`,
      tone: 'success',
      href: '/a-examiner',
    });
    emitDataChanged();
    return result.data;
  }
  return DfmStore.approveCourier(courierId);
}

export async function acknowledgeAssignment(
  assignmentId: string,
  status: 'RECUE' | 'EN_COURS' | 'REJETEE_ERREUR',
  notes?: string
): Promise<Courier> {
  if (isSupabaseDataMode()) {
    if (status === 'EN_COURS') {
      const result = await takeAssignmentInChargeAction(assignmentId);
      if (!result.ok) throw new Error(result.error);
      emitDataChanged();
      return result.data;
    }
    // Resolve courier via transition action helper: reuse get + apply
    const all = await listIncomingCouriers();
    const found = all.find((c) => c.assignments.some((a) => a.id === assignmentId));
    if (!found) throw new Error('Affectation introuvable');
    const actionCode = status === 'REJETEE_ERREUR' ? 'SIGNALER_ERREUR' : 'ACCUSER_RECEPTION';
    const result = await applyWorkflowTransitionAction(found.id, actionCode, {
      assignmentId,
      assignmentStatus: status === 'RECUE' ? 'RECUE' : status,
      notes,
      reason: notes,
    });
    if (!result.ok) throw new Error(result.error);
    emitDataChanged();
    return result.data;
  }
  return DfmStore.acknowledgeAssignment(assignmentId, status, notes);
}

export async function completeAssignment(
  assignmentId: string,
  notes: string,
  attachment?: File | null
): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const all = await listIncomingCouriers();
    const found = all.find((c) => c.assignments.some((a) => a.id === assignmentId));
    if (!found) throw new Error('Affectation introuvable');
    const result = await completeAssignmentWithAttachmentAction(found.id, assignmentId, notes, attachment);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: 'Traitement terminé',
      message: found.internalNumber,
      tone: 'success',
      href: '/affectations',
    });
    emitDataChanged();
    return result.data;
  }
  return DfmStore.completeAssignment(assignmentId, notes, attachment?.name);
}

export async function executeInstructionAction(
  assignmentId: string,
  instructionActionId: string,
  result?: string
): Promise<Courier> {
  if (!isSupabaseDataMode()) {
    const courier = DfmStore.getCouriers().find((item) => item.assignments.some((assignment) => assignment.id === assignmentId));
    const assignment = courier?.assignments.find((item) => item.id === assignmentId);
    const action = assignment?.instructionActions?.find((item) => item.id === instructionActionId);
    if (!courier || !assignment || !action) throw new Error('Consigne introuvable.');
    if (action.requiresReport && !result?.trim()) throw new Error('Un résultat est obligatoire.');
    action.status = 'EXECUTEE'; action.result = result?.trim() || 'Consigne confirmée.'; action.completedAt = new Date().toISOString();
    DfmStore.saveCourier(courier); emitDataChanged(); return courier;
  }
  const response = await completeInstructionAction(assignmentId, instructionActionId, result);
  if (!response.ok) throw new Error(response.error);
  emitDataChanged();
  return response.data;
}

/** Tous les courriers (entrants) avec affectations — pour unités. */
export async function listCouriersWithAssignments(): Promise<Courier[]> {
  return listIncomingCouriers();
}

export async function listOutgoingCouriers(): Promise<Courier[]> {
  if (isSupabaseDataMode()) {
    const result = await listOutgoingCouriersAction();
    if (!result.ok) throw new Error(result.error);
    return result.data;
  }
  return DfmStore.getCouriers().filter((c) => c.direction === 'SORTANT');
}

export async function registerOutgoingCourier(input: {
  recipientExternal: string;
  subject: string;
  documentDate?: string;
  description?: string;
  linkedCourierId?: string;
  fileName?: string;
}): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const result = await registerOutgoingCourierAction(input);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: 'Courrier sortant enregistré',
      message: `N° ${result.data.internalNumber}`,
      tone: 'success',
      href: '/courriers-sortants',
    });
    emitDataChanged();
    return result.data;
  }
  const { createCourierRepository } = await import('@/infrastructure/repositories/factory');
  return createCourierRepository().registerOutgoing(DfmStore.getCurrentUser(), input);
}

export async function updateOutgoingCourier(
  courierId: string,
  input: { recipientExternal?: string; subject?: string; documentDate?: string; description?: string; linkedCourierId?: string | null }
): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const result = await updateOutgoingCourierAction(courierId, input);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: 'Courrier sortant modifié',
      message: `${result.data.internalNumber} a été mis à jour.`,
      tone: 'success',
      href: '/courriers-sortants',
    });
    emitDataChanged();
    return result.data;
  }
  const { createCourierRepository } = await import('@/infrastructure/repositories/factory');
  return createCourierRepository().updateOutgoing(DfmStore.getCurrentUser(), courierId, input);
}

export async function dispatchOutgoingCourier(courierId: string): Promise<Courier> {
  if (isSupabaseDataMode()) {
    const result = await dispatchOutgoingCourierAction(courierId);
    if (!result.ok) throw new Error(result.error);
    emitAppNotification({
      title: 'Courrier expédié',
      message: result.data.internalNumber,
      tone: 'success',
      href: '/courriers-sortants',
    });
    emitDataChanged();
    return result.data;
  }
  const { createCourierRepository } = await import('@/infrastructure/repositories/factory');
  return createCourierRepository().dispatchOutgoing(DfmStore.getCurrentUser(), courierId);
}

export async function signOutgoingCourier(
  courierId: string,
  destination: 'SECRETARIAT' | 'UNITES',
  unitIds: string[] = []
): Promise<Courier> {
  if (!isSupabaseDataMode()) {
    const signed = DfmStore.signOutgoingCourier(courierId, destination, unitIds);
    emitDataChanged();
    return signed;
  }
  const result = await signOutgoingCourierAction(courierId, destination, unitIds);
  if (!result.ok) throw new Error(result.error);
  emitDataChanged();
  return result.data;
}
