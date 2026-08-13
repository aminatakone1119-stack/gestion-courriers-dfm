/** Rôles assignables via l’UI Administration — jamais SUPER_ADMIN. */
export const ASSIGNABLE_ROLE_CODES = [
  'ADMIN_SECURITE',
  'DIRECTRICE',
  'DFM_ADJOINTE',
  'SECRETAIRE_COURRIER',
  'CHEF_UNITE',
  'AGENT_TRAITEMENT',
] as const;

export type AssignableRoleCode = (typeof ASSIGNABLE_ROLE_CODES)[number];

export const ROLE_ID_BY_CODE: Record<string, string> = {
  SUPER_ADMIN: 'role-super-admin',
  ADMIN_SECURITE: 'role-admin-securite',
  DIRECTRICE: 'role-directrice',
  DFM_ADJOINTE: 'role-dfm-adjointe',
  SECRETAIRE_COURRIER: 'role-secretaire',
  CHEF_UNITE: 'role-chef-unite',
  AGENT_TRAITEMENT: 'role-agent-traitement',
};

export const SUPER_ADMIN_MAX = 2;

export function isAssignableRole(code: string): code is AssignableRoleCode {
  return (ASSIGNABLE_ROLE_CODES as readonly string[]).includes(code);
}

export function isSuperAdminRole(code: string): boolean {
  return code === 'SUPER_ADMIN';
}

/** Les comptes Super Admin ne sont visibles / gérables que par un Super Admin. */
export function canManageSuperAdminAccounts(actorRoleCode: string): boolean {
  return actorRoleCode === 'SUPER_ADMIN';
}
