import { assertCan } from '@/lib/authorization/can';
import { DfmStore } from '@/lib/mock-store';
import type { UserProfile } from '@/lib/types';
import type {
  CourierRepository,
  RecordDecisionInput,
  RegisterIncomingInput,
  RegisterOutgoingInput,
  UpdateOutgoingInput,
} from '@/core/application/ports';

/**
 * Adaptateur mock : délègue à DfmStore tout en appliquant les guards permission
 * avant chaque mutation (prépare le basculement Supabase).
 */
export class MockCourierRepository implements CourierRepository {
  async listCouriers() {
    return DfmStore.getCouriers();
  }

  async getCourierById(id: string) {
    return DfmStore.getCourierById(id) ?? null;
  }

  async registerIncoming(actor: UserProfile, data: RegisterIncomingInput) {
    assertCan(actor, 'courrier.entrant.creer');
    return DfmStore.registerIncomingCourier(data);
  }

  async submitToReview(actor: UserProfile, courierId: string) {
    const courier = DfmStore.getCourierById(courierId);
    if (courier?.direction === 'SORTANT') {
      assertCan(actor, 'courrier.sortant.enregistrer');
      if (courier.status !== 'ENREGISTRE') throw new Error('Ce courrier sortant a déjà été transmis.');
      const updated = {
        ...courier,
        status: 'EN_ATTENTE_SIGNATURE' as const,
        currentStep: 'En attente de signature de la Directrice',
        updatedAt: new Date().toISOString(),
      };
      DfmStore.saveCourier(updated);
      return updated;
    }
    assertCan(actor, 'courrier.entrant.transmettre_examen');
    return DfmStore.submitToDirectrice(courierId);
  }

  async recordDecision(actor: UserProfile, courierId: string, data: RecordDecisionInput) {
    assertCan(actor, 'courrier.decider');
    return DfmStore.recordDecision(courierId, data);
  }

  async acknowledgeAssignment(
    actor: UserProfile,
    assignmentId: string,
    status: 'RECUE' | 'EN_COURS' | 'REJETEE_ERREUR',
    notes?: string
  ) {
    if (status === 'REJETEE_ERREUR') {
      assertCan(actor, 'affectation.signaler_erreur');
    } else {
      assertCan(actor, 'affectation.accuser_reception');
    }
    return DfmStore.acknowledgeAssignment(assignmentId, status, notes);
  }

  async completeAssignment(
    actor: UserProfile,
    assignmentId: string,
    notes: string,
    attachmentName?: string
  ) {
    assertCan(actor, 'traitement.terminer');
    return DfmStore.completeAssignment(assignmentId, notes, attachmentName);
  }

  async listOutgoingCouriers() {
    return DfmStore.getCouriers().filter((c) => c.direction === 'SORTANT');
  }

  async registerOutgoing(actor: UserProfile, data: RegisterOutgoingInput) {
    assertCan(actor, 'courrier.sortant.creer');
    const now = new Date().toISOString();
    const internalNumber = DfmStore.generateInternalNumber('SORTANT');
    const courier = {
      id: `sortant-${Date.now()}`,
      direction: 'SORTANT' as const,
      internalNumber,
      receptionDate: now.slice(0, 10),
      documentDate: data.documentDate ?? now.slice(0, 10),
      sender: 'Direction des Finances et du Matériel (DFM-MTFPDS)',
      recipientExternal: data.recipientExternal,
      subject: data.subject,
      description: data.description,
      courierType: data.courierType ?? 'Note / Réponse Sortante',
      priority: data.priority ?? ('NORMALE' as const),
      confidentiality: data.confidentiality ?? ('PUBLIC' as const),
      status: 'ENREGISTRE' as const,
      registeredBy: actor.id,
      originUnitId: actor.unitId,
      currentStep: 'Enregistré — prêt à expédier',
      linkedCourierId: data.linkedCourierId,
      documents: data.fileName
        ? [
            {
              id: `doc-s-${Date.now()}`,
              courierId: `sortant-${Date.now()}`,
              title: data.fileName,
              category: 'REPONSE' as const,
              fileName: data.fileName,
              fileSize: 0,
              mimeType: 'application/pdf',
              fileUrl: '#',
              version: 1,
              uploadedAt: now,
            },
          ]
        : [],
      decisions: [],
      assignments: [],
      createdAt: now,
      updatedAt: now,
    };
    DfmStore.saveCourier(courier);
    return courier;
  }

  async updateOutgoing(actor: UserProfile, courierId: string, data: UpdateOutgoingInput) {
    assertCan(actor, 'courrier.sortant.enregistrer');
    const c = DfmStore.getCourierById(courierId);
    if (!c || c.direction !== 'SORTANT') throw new Error('Courrier sortant introuvable');
    if (c.status !== 'ENREGISTRE') throw new Error('Ce courrier transmis à la directrice ne peut plus être modifié.');
    const updated = {
      ...c,
      recipientExternal: data.recipientExternal ?? c.recipientExternal,
      subject: data.subject ?? c.subject,
      linkedCourierId:
        data.linkedCourierId === null ? undefined : data.linkedCourierId ?? c.linkedCourierId,
      priority: data.priority ?? c.priority,
      updatedAt: new Date().toISOString(),
    };
    DfmStore.saveCourier(updated);
    return updated;
  }

  async dispatchOutgoing(actor: UserProfile, courierId: string) {
    assertCan(actor, 'courrier.sortant.expedier');
    const c = DfmStore.getCourierById(courierId);
    if (!c || c.direction !== 'SORTANT') throw new Error('Courrier sortant introuvable');
    if (c.status !== 'PRET_EXPEDITION') throw new Error('Ce courrier doit être signé avant expédition.');
    const updated = {
      ...c,
      status: 'TERMINE' as const,
      currentStep: 'Expédié aux destinataires',
      closedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    DfmStore.saveCourier(updated);
    return updated;
  }
}
