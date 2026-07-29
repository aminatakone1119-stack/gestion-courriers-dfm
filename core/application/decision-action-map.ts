import type { RecordDecisionInput } from './ports';

/** Mapping décision métier → code action workflow (pur, testable). */
export function resolveActionCodeForDecision(
  decisionType: RecordDecisionInput['decisionType'],
  applySignature?: boolean
): string {
  if (applySignature || decisionType === 'VISER_SIGNER') return 'VISER_SIGNER';
  switch (decisionType) {
    case 'REJETE':
      return 'REJETER';
    case 'CLASSER_DIRECTEMENT':
      return 'CLASSER';
    case 'CORRECTION_REQUISE':
      return 'RETOUR_CORRECTION';
    case 'IMPUTE':
    case 'APPROUVE':
    default:
      return 'IMPUTER';
  }
}
