import type { Assignment, CourierStatus, DirectionType } from '@/lib/types';

export type CourierStatusAudience = 'DIRECTRICE' | 'SECRETAIRE' | 'UNITE';

type DisplayCourier = {
  status: CourierStatus;
  direction?: DirectionType;
};

export type DisplayAssignment = {
  status?: Assignment['status'];
  unitLabel?: string;
};

export const COURIER_STATUS_LABELS: Record<CourierStatus, Record<CourierStatusAudience, string>> = {
  BROUILLON: { DIRECTRICE: 'Brouillon', SECRETAIRE: 'Brouillon', UNITE: 'Brouillon' },
  ENREGISTRE: { DIRECTRICE: 'Enregistré', SECRETAIRE: 'Enregistré', UNITE: 'Enregistré' },
  A_EXAMINER: { DIRECTRICE: 'À examiner', SECRETAIRE: 'Transmis à la Directrice', UNITE: 'En examen par la Directrice' },
  IMPUTE: { DIRECTRICE: 'Imputé', SECRETAIRE: 'Transmis à l’unité concernée', UNITE: 'Reçu par l’unité concernée' },
  EN_TRAITEMENT: { DIRECTRICE: 'En traitement', SECRETAIRE: 'En cours de traitement', UNITE: 'En cours de traitement' },
  RETOUR_SECRETARIAT: { DIRECTRICE: 'Retourné', SECRETAIRE: 'Retourné au Secrétariat', UNITE: 'Retourné au Secrétariat' },
  EN_ATTENTE_SIGNATURE: { DIRECTRICE: 'À signer', SECRETAIRE: 'Transmis pour signature', UNITE: 'En attente de signature' },
  PRET_EXPEDITION: { DIRECTRICE: 'Prêt à expédier', SECRETAIRE: 'Prêt à expédier', UNITE: 'Prêt à expédier' },
  TRANSMIS_UNITES: { DIRECTRICE: 'Transmis aux unités', SECRETAIRE: 'Transmis aux unités', UNITE: 'Reçu par l’unité' },
  TERMINE: { DIRECTRICE: 'Terminé', SECRETAIRE: 'Traitement terminé', UNITE: 'Traitement terminé' },
  REJETE: { DIRECTRICE: 'Rejeté', SECRETAIRE: 'Retourné pour correction', UNITE: 'Rejeté' },
  ARCHIVE: { DIRECTRICE: 'Archivé', SECRETAIRE: 'Archivé', UNITE: 'Archivé' },
};

export function getCourierStatusAudience(role: string): CourierStatusAudience {
  if (role === 'SECRETAIRE_COURRIER') return 'SECRETAIRE';
  if (role === 'CHEF_UNITE' || role === 'AGENT_TRAITEMENT') return 'UNITE';
  return 'DIRECTRICE';
}

export function getCourierDisplayStatus({
  courier,
  role,
  assignment,
}: {
  courier: DisplayCourier;
  role: string;
  assignment?: DisplayAssignment;
}): string {
  const audience = getCourierStatusAudience(role);
  const unit = assignment?.unitLabel?.trim();

  if (unit) {
    if (assignment?.status === 'ASSIGNEE') return `Transmis à ${unit}`;
    if (assignment?.status === 'RECUE') return `Reçu par ${unit}`;
    if (assignment?.status === 'EN_COURS') return `En cours de traitement à ${unit}`;
    if (assignment?.status === 'TERMINEE') return `Traitement terminé par ${unit}`;
    if (courier.status === 'IMPUTE' || courier.status === 'TRANSMIS_UNITES') {
      return audience === 'UNITE' ? `Reçu par ${unit}` : `Transmis à ${unit}`;
    }
    if (courier.status === 'EN_TRAITEMENT') return `En cours de traitement à ${unit}`;
  }

  return COURIER_STATUS_LABELS[courier.status][audience];
}
