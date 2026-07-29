import { assertCan, can } from '@/lib/authorization/can';
import type { Courier, UserProfile } from '@/lib/types';
import type {
  AvailableTransition,
  TransitionPayload,
  WorkflowRepository,
  WorkflowSideEffect,
  WorkflowStep,
  WorkflowTemplate,
} from '@/core/application/workflow-ports';
import type { CourierRepository, RecordDecisionInput } from '@/core/application/ports';

/**
 * Orchestre les transitions configurables (SOLID S : une responsabilité = avancer le circuit).
 * Les side-effects techniques restent un catalogue fermé.
 */
export class TransitionService {
  constructor(
    private readonly workflows: WorkflowRepository,
    private readonly couriers: CourierRepository
  ) {}

  async listAvailable(courierId: string, actor: UserProfile): Promise<AvailableTransition[]> {
    return this.workflows.listAvailableTransitions(courierId, actor);
  }

  async submitToReview(actor: UserProfile, courierId: string): Promise<Courier> {
    await this.workflows.applyTransition(actor, courierId, 'TRANSMETTRE_EXAMEN');
    const courier = await this.couriers.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable après transition');
    return courier;
  }

  async applyDirectorAction(
    actor: UserProfile,
    courierId: string,
    actionCode: string,
    data: RecordDecisionInput
  ): Promise<Courier> {
    const payload: TransitionPayload = {
      decisionType: data.decisionType,
      instructions: data.instructions,
      assignedUnitIds: data.assignedUnitIds,
      priority: data.priority,
      deadline: data.deadline,
      observationDfmAdjoint: data.observationDfmAdjoint,
      observationDfm: data.observationDfm,
      reason: data.rejectionReason,
      applySignature: data.applySignature,
    };
    await this.workflows.applyTransition(actor, courierId, actionCode, payload);
    const courier = await this.couriers.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable après décision');
    return courier;
  }

  async applyUnitAction(
    actor: UserProfile,
    courierId: string,
    actionCode: string,
    payload: TransitionPayload
  ): Promise<Courier> {
    await this.workflows.applyTransition(actor, courierId, actionCode, payload);
    const courier = await this.couriers.getCourierById(courierId);
    if (!courier) throw new Error('Courrier introuvable après action unité');
    return courier;
  }
}

export { resolveActionCodeForDecision } from './decision-action-map';

export function filterTransitionsForActor(
  transitions: AvailableTransition[],
  actor: UserProfile
): AvailableTransition[] {
  return transitions.map((t) => ({
    ...t,
    allowed: !t.requiredPermission || can(actor, t.requiredPermission),
  }));
}

export function assertTransitionPermission(
  actor: UserProfile,
  permission?: string
): void {
  if (permission) assertCan(actor, permission);
}

export type SideEffectHandlerContext = {
  actor: UserProfile;
  courierId: string;
  payload?: TransitionPayload;
  toStep: WorkflowStep;
  template: WorkflowTemplate;
};

export type SideEffectHandler = (ctx: SideEffectHandlerContext) => Promise<void>;

export function buildSideEffectList(raw: unknown): WorkflowSideEffect[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((x): x is WorkflowSideEffect => typeof x === 'string');
}
