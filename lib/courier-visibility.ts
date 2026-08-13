import type { Courier, UserProfile } from '@/lib/types';

/**
 * Restreint la liste aux courriers réellement adressés à l'acteur connecté.
 * Le secrétariat garde la vue complète de réception et de suivi.
 */
export function canViewIncomingCourier(actor: UserProfile, courier: Courier): boolean {
  if (actor.roleCode === 'DIRECTRICE' || actor.roleCode === 'DFM_ADJOINTE') {
    // Le secrétariat garde les courriers au statut ENREGISTRE jusqu'à la
    // transmission explicite. La direction ne voit donc jamais un brouillon.
    return courier.status !== 'ENREGISTRE';
  }

  if (actor.roleCode === 'CHEF_UNITE' || actor.roleCode === 'AGENT_TRAITEMENT') {
    return courier.assignments.some(
      (assignment) => assignment.unitId === actor.unitId || assignment.assignedUserId === actor.id
    );
  }

  return true;
}

export function filterIncomingCouriersForActor(actor: UserProfile, couriers: Courier[]): Courier[] {
  return couriers.filter((courier) => canViewIncomingCourier(actor, courier));
}
