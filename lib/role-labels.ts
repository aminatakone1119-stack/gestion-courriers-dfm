/** Libellés métier des rôles — jamais afficher les codes techniques bruts en UI. */
const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Administrateur',
  ADMIN_SECURITE: 'Administrateur',
  DIRECTRICE: 'Directrice',
  DFM_ADJOINTE: 'DFM Adjointe',
  SECRETAIRE_COURRIER: 'Service Courrier',
  CHEF_UNITE: 'Chef d’unité',
  AGENT_TRAITEMENT: 'Agent',
  AUDITEUR_LECTURE: 'Auditeur',
};

export function roleLabel(roleCode: string): string {
  return ROLE_LABELS[roleCode] ?? roleCode;
}
