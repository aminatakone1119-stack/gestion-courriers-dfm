import type { PermissionEffect, ScopeType, UserPermission, UserProfile } from '@/lib/types';

export type PermissionContext = {
  scope?: ScopeType;
  resourceOwnerId?: string;
  assignedUserId?: string;
  unitId?: string;
};

export type EffectivePermissionSource = 'DENY_DIRECT' | 'ALLOW_DIRECT' | 'ROLE' | 'SUPER_ADMIN' | 'NONE';

export type PermissionDecision = {
  allowed: boolean;
  source: EffectivePermissionSource;
  permissionCode: string;
};

/** Périmètre maximal du rôle Administrateur, y compris face aux droits directs. */
export const ADMIN_SECURITY_PERMISSION_ALLOWLIST = [
  'utilisateur.lire', 'utilisateur.creer', 'utilisateur.modifier',
  'utilisateur.desactiver', 'utilisateur.reinitialiser_mdp',
  'role.lire', 'role.gerer', 'permission.attribuer',
  'unite.lire', 'unite.gerer', 'parametre.gerer', 'type_courrier.gerer',
  'workflow.lire', 'workflow.creer', 'workflow.publier',
  'workflow.archiver', 'workflow.gerer',
  'document.modele.lire', 'document.modele.gerer', 'document.modele.restaurer',
] as const;

/** Catalogue rôles → permissions (source unique côté app, miroir seed SQL). */
export const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SUPER_ADMIN: ['*'],
  DIRECTRICE: [
    'courrier.entrant.lire',
    'courrier.sortant.lire',
    'courrier.examiner',
    'courrier.decider',
    'courrier.imputer',
    'courrier.retourner_correction',
    'courrier.definir_echeance',
    'courrier.classer_directement',
    'courrier.reouvrir',
    'signature.gerer_propre',
    'signature.appliquer',
    'dashboard.organisation.lire',
    'audit.lire',
    'document.imprimer',
    'document.personnaliser',
    'document.modele.lire',
  ],
  DFM_ADJOINTE: [
    'courrier.entrant.lire',
    'courrier.sortant.lire',
    'courrier.examiner',
    'courrier.decider',
    'courrier.imputer',
    'courrier.retourner_correction',
    'courrier.definir_echeance',
    'courrier.classer_directement',
    'courrier.reouvrir',
    'signature.gerer_propre',
    'signature.appliquer',
    'dashboard.organisation.lire',
    'audit.lire',
    'utilisateur.lire',
    'utilisateur.creer',
    'utilisateur.modifier',
    'utilisateur.desactiver',
    'utilisateur.reinitialiser_mdp',
    'role.lire',
    'role.gerer',
    'permission.attribuer',
    'unite.lire',
    'unite.gerer',
    'parametre.gerer',
    'type_courrier.gerer',
    'workflow.gerer',
  ],
  ADMIN_SECURITE: [
    ...ADMIN_SECURITY_PERMISSION_ALLOWLIST,
  ],
  SECRETAIRE_COURRIER: [
    'courrier.entrant.lire',
    'courrier.entrant.creer',
    'courrier.entrant.modifier_brouillon',
    'courrier.entrant.enregistrer',
    'courrier.entrant.transmettre_examen',
    'courrier.sortant.lire',
    'courrier.sortant.creer',
    'courrier.sortant.enregistrer',
    'courrier.sortant.expedier',
    'affectation.creer',
    'dashboard.personnel.lire',
    'dashboard.unite.lire',
    'document.imprimer',
    'document.personnaliser',
    'document.modele.lire',
  ],
  CHEF_UNITE: [
    'courrier.entrant.lire',
    'affectation.accuser_reception',
    'affectation.prendre_en_charge',
    'affectation.signaler_erreur',
    'traitement.mettre_a_jour',
    'traitement.ajouter_document',
    'traitement.terminer',
    'dashboard.unite.lire',
  ],
  AGENT_TRAITEMENT: [
    'courrier.entrant.lire',
    'affectation.accuser_reception',
    'affectation.prendre_en_charge',
    'affectation.signaler_erreur',
    'traitement.mettre_a_jour',
    'traitement.ajouter_document',
    'traitement.terminer',
    'dashboard.unite.lire',
  ],
};

/** Permissions volontairement exclues des rôles même lorsqu'ils ont un accès large. */
export const ROLE_PERMISSION_EXCLUSIONS: Record<string, string[]> = {
  // L'enregistrement initial relève exclusivement du secrétariat courrier.
  DIRECTRICE: ['courrier.entrant.creer'],
};

function resolveDirect(
  directs: UserPermission[],
  permissionCode: string
): PermissionEffect | null {
  const match = directs.find((p) => p.permissionCode === permissionCode);
  return match?.effect ?? null;
}

function scopeAllows(required: ScopeType | undefined, granted: ScopeType | undefined): boolean {
  if (!required) return true;
  if (!granted) return true;
  const rank: Record<ScopeType, number> = {
    OWN: 1,
    ASSIGNED: 2,
    UNIT: 3,
    UNIT_TREE: 4,
    ORGANIZATION: 5,
    SPECIFIC: 0,
  };
  // ORGANIZATION couvre tout ; OWN ne couvre que OWN
  if (granted === 'ORGANIZATION') return true;
  if (granted === 'SPECIFIC') return required === 'SPECIFIC';
  return rank[granted] >= rank[required];
}

/**
 * Moteur d'autorisation pur (testable, sans React / Supabase).
 * Priorité : DENY direct > ALLOW direct > rôle > refus.
 */
export function evaluatePermission(
  user: UserProfile,
  permissionCode: string,
  directPermissions: UserPermission[] = user.directPermissions ?? [],
  context?: PermissionContext
): PermissionDecision {
  if (!user.active) {
    return { allowed: false, source: 'NONE', permissionCode };
  }

  if (
    user.roleCode === 'ADMIN_SECURITE' &&
    !ADMIN_SECURITY_PERMISSION_ALLOWLIST.includes(
      permissionCode as (typeof ADMIN_SECURITY_PERMISSION_ALLOWLIST)[number]
    )
  ) {
    return { allowed: false, source: 'NONE', permissionCode };
  }

  if (user.roleCode === 'SUPER_ADMIN') {
    return { allowed: true, source: 'SUPER_ADMIN', permissionCode };
  }

  const excludedRolePerms = ROLE_PERMISSION_EXCLUSIONS[user.roleCode] ?? [];
  if (excludedRolePerms.includes(permissionCode)) {
    return { allowed: false, source: 'NONE', permissionCode };
  }

  const direct = resolveDirect(directPermissions, permissionCode);
  if (direct === 'DENY') {
    return { allowed: false, source: 'DENY_DIRECT', permissionCode };
  }
  if (direct === 'ALLOW') {
    const grantedScope = directPermissions.find((p) => p.permissionCode === permissionCode)?.scope;
    if (!scopeAllows(context?.scope, grantedScope)) {
      return { allowed: false, source: 'NONE', permissionCode };
    }
    return { allowed: true, source: 'ALLOW_DIRECT', permissionCode };
  }

  const rolePerms = ROLE_PERMISSION_MAP[user.roleCode] ?? [];
  if (rolePerms.includes('*') || rolePerms.includes(permissionCode)) {
    return { allowed: true, source: 'ROLE', permissionCode };
  }

  return { allowed: false, source: 'NONE', permissionCode };
}

export function can(
  user: UserProfile,
  permissionCode: string,
  directPermissions?: UserPermission[],
  context?: PermissionContext
): boolean {
  return evaluatePermission(user, permissionCode, directPermissions, context).allowed;
}

export class ForbiddenError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(permissionCode: string) {
    super(`Permission refusée: ${permissionCode}`);
    this.name = 'ForbiddenError';
  }
}

export function assertCan(
  user: UserProfile,
  permissionCode: string,
  directPermissions?: UserPermission[],
  context?: PermissionContext
): void {
  if (!can(user, permissionCode, directPermissions, context)) {
    throw new ForbiddenError(permissionCode);
  }
}
