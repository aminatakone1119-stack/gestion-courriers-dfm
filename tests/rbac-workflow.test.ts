/**
 * Phase 9 — tests unitaires (Node test runner + strip-types).
 * yarn test
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { can, evaluatePermission } from '../lib/authorization/can.ts';
import { resolveActionCodeForDecision } from '../core/application/decision-action-map.ts';
import { canViewIncomingCourier } from '../lib/courier-visibility.ts';
import { canAdminSecurityAccessRoute } from '../lib/authorization/admin-route-access.ts';
import { currentAssignment, latestAssignment, latestDecision } from '../lib/courier-tracking.ts';
import { getCourierDisplayStatus } from '../lib/courier-display-status.ts';
import { isNavigationItemActive } from '../lib/navigation-active.ts';
import type { Assignment, Courier, Decision, UserProfile } from '../lib/types.ts';

const secretaire: UserProfile = {
  id: 'u1',
  email: 'sec@dfm.ml',
  fullName: 'Secrétaire',
  roleCode: 'SECRETAIRE_COURRIER',
  unitId: 'SECRETARIAT_COURRIER',
  active: true,
  directPermissions: [],
};

const directrice: UserProfile = {
  ...secretaire,
  id: 'u2',
  roleCode: 'DIRECTRICE',
};

const inactive: UserProfile = {
  ...secretaire,
  active: false,
};

const securityAdmin: UserProfile = {
  ...secretaire,
  id: 'u-admin',
  roleCode: 'ADMIN_SECURITE',
};

const superAdmin: UserProfile = {
  ...secretaire,
  id: 'u-super-admin',
  roleCode: 'SUPER_ADMIN',
};

describe('Statuts affichés selon le rôle', () => {
  it('conserve le statut réel tout en adaptant le libellé', () => {
    const courier = { status: 'A_EXAMINER' as const, direction: 'ENTRANT' as const };
    assert.equal(getCourierDisplayStatus({ courier, role: 'DIRECTRICE' }), 'À examiner');
    assert.equal(getCourierDisplayStatus({ courier, role: 'SECRETAIRE_COURRIER' }), 'Transmis à la Directrice');
    assert.equal(courier.status, 'A_EXAMINER');
  });

  it('précise la progression lorsque l’unité est connue', () => {
    const courier = { status: 'EN_TRAITEMENT' as const, direction: 'ENTRANT' as const };
    assert.equal(getCourierDisplayStatus({ courier, role: 'SECRETAIRE_COURRIER', assignment: { status: 'ASSIGNEE', unitLabel: 'DAMP' } }), 'Transmis à DAMP');
    assert.equal(getCourierDisplayStatus({ courier, role: 'SECRETAIRE_COURRIER', assignment: { status: 'RECUE', unitLabel: 'DAMP' } }), 'Reçu par DAMP');
    assert.equal(getCourierDisplayStatus({ courier, role: 'SECRETAIRE_COURRIER', assignment: { status: 'EN_COURS', unitLabel: 'DAMP' } }), 'En cours de traitement à DAMP');
    assert.equal(getCourierDisplayStatus({ courier, role: 'CHEF_UNITE', assignment: { status: 'TERMINEE', unitLabel: 'DAMP' } }), 'Traitement terminé par DAMP');
  });

  it('couvre les statuts de signature pour la Secrétaire', () => {
    assert.equal(getCourierDisplayStatus({ courier: { status: 'EN_ATTENTE_SIGNATURE' }, role: 'DIRECTRICE' }), 'À signer');
    assert.equal(getCourierDisplayStatus({ courier: { status: 'EN_ATTENTE_SIGNATURE' }, role: 'SECRETAIRE_COURRIER' }), 'Transmis pour signature');
  });
});

describe('RBAC can()', () => {
  it('autorise le secrétariat à créer un entrant', () => {
    assert.equal(can(secretaire, 'courrier.entrant.creer'), true);
  });

  it('refuse l’examen Directrice au secrétariat', () => {
    assert.equal(can(secretaire, 'courrier.examiner'), false);
  });

  it('limite la Directrice au métier et à la personnalisation documentaire', () => {
    assert.equal(can(directrice, 'utilisateur.creer'), false);
    assert.equal(can(directrice, 'utilisateur.reinitialiser_mdp'), false);
    assert.equal(can(directrice, 'document.imprimer'), true);
    assert.equal(can(directrice, 'document.personnaliser'), true);
    assert.equal(can(directrice, 'document.modele.gerer'), false);
  });

  it('refuse à la Directrice l’enregistrement initial des courriers', () => {
    assert.equal(can(directrice, 'courrier.entrant.creer'), false);
  });

  it('refuse tout si profil inactif', () => {
    assert.equal(can(inactive, 'courrier.entrant.lire'), false);
  });

  it('DENY direct prime sur le rôle', () => {
    const user: UserProfile = {
      ...secretaire,
      directPermissions: [
        {
          permissionCode: 'courrier.entrant.creer',
          effect: 'DENY',
          scope: 'ORGANIZATION',
        },
      ],
    };
    const decision = evaluatePermission(user, 'courrier.entrant.creer');
    assert.equal(decision.allowed, false);
    assert.equal(decision.source, 'DENY_DIRECT');
  });
});

describe('resolveActionCodeForDecision', () => {
  it('mappe REJETE → REJETER', () => {
    assert.equal(resolveActionCodeForDecision('REJETE'), 'REJETER');
  });
  it('mappe CLASSER_DIRECTEMENT → CLASSER', () => {
    assert.equal(resolveActionCodeForDecision('CLASSER_DIRECTEMENT'), 'CLASSER');
  });
  it('mappe signature → VISER_SIGNER', () => {
    assert.equal(resolveActionCodeForDecision('IMPUTE', true), 'VISER_SIGNER');
  });
  it('mappe IMPUTE → IMPUTER', () => {
    assert.equal(resolveActionCodeForDecision('IMPUTE'), 'IMPUTER');
  });
});

describe('sélection fiable du suivi', () => {
  const assignment = (id: string, status: Assignment['status'], date: string): Assignment => ({
    id, courierId: 'c1', decisionId: 'd1', unitId: id, isMainRecipient: false,
    status, assignedAt: date,
  });
  const decision = (id: string, date: string): Decision => ({
    id, courierId: 'c1', reviewedBy: 'u2', reviewerRole: 'DIRECTRICE', decisionType: 'IMPUTE',
    instructions: [], assignedUnitIds: [], priority: 'NORMALE', createdAt: date,
  });

  it('choisit la dernière affectation sans dépendre de l’ordre du tableau', () => {
    const old = assignment('old', 'TERMINEE', '2026-08-01T08:00:00Z');
    const recent = assignment('recent', 'TERMINEE', '2026-08-20T08:00:00Z');
    assert.equal(latestAssignment([recent, old])?.id, 'recent');
    assert.equal(latestAssignment([old, recent])?.id, 'recent');
  });

  it('privilégie une affectation encore active comme responsabilité actuelle', () => {
    const completed = assignment('done', 'TERMINEE', '2026-08-22T08:00:00Z');
    const active = assignment('active', 'EN_COURS', '2026-08-20T08:00:00Z');
    assert.equal(currentAssignment([completed, active])?.id, 'active');
  });

  it('choisit la dernière décision sans dépendre de l’ordre du tableau', () => {
    assert.equal(latestDecision([decision('new', '2026-08-20T08:00:00Z'), decision('old', '2026-08-01T08:00:00Z')])?.id, 'new');
  });
});

describe('navigation ADMIN_SECURITE', () => {
  it('n’active qu’une seule entrée du menu Administration', () => {
    const routes = ['/administration','/administration/utilisateurs','/administration/roles','/administration/organisation','/administration/configuration','/administration/workflows','/administration/audit'];
    for (const pathname of routes) {
      const active = routes.filter((href) => isNavigationItemActive(pathname, href));
      assert.deepEqual(active, [pathname]);
    }
    assert.equal(isNavigationItemActive('/administration/roles/detail', '/administration/roles'), true);
    assert.equal(isNavigationItemActive('/administration/roles/detail', '/administration'), false);
  });

  it('autorise uniquement les écrans administratifs', () => {
    assert.equal(canAdminSecurityAccessRoute('/administration'), true);
    assert.equal(canAdminSecurityAccessRoute('/administration/utilisateurs'), true);
    assert.equal(canAdminSecurityAccessRoute('/administration/roles'), true);
    assert.equal(canAdminSecurityAccessRoute('/administration/organisation'), true);
    assert.equal(canAdminSecurityAccessRoute('/administration/workflows'), true);
    assert.equal(canAdminSecurityAccessRoute('/administration/audit'), true);
    assert.equal(canAdminSecurityAccessRoute('/configuration'), true);
    assert.equal(canAdminSecurityAccessRoute('/parametres/profil'), true);
    assert.equal(canAdminSecurityAccessRoute('/'), false);
    assert.equal(canAdminSecurityAccessRoute('/courriers-entrants'), false);
    assert.equal(canAdminSecurityAccessRoute('/archives'), false);
  });

  it('ne donne pas implicitement accès au journal d’audit', () => {
    assert.equal(can(securityAdmin, 'audit.lire'), false);
  });

  it('autorise le chargement administratif pour Administrateur et Super Administrateur', () => {
    assert.equal(can(securityAdmin, 'utilisateur.lire'), true);
    assert.equal(can(superAdmin, 'utilisateur.lire'), true);
    assert.equal(can(superAdmin, 'audit.lire'), true);
  });
});

describe('visibilite du circuit entrant', () => {
  const incoming = (status: Courier['status']): Courier => ({
    id: `c-${status}`,
    direction: 'ENTRANT',
    internalNumber: '2026/0001/DFM',
    receptionDate: '2026-08-12',
    documentDate: '2026-08-12',
    sender: 'Expediteur',
    subject: 'Objet du courrier',
    courierType: 'Courrier general',
    priority: 'NORMALE',
    confidentiality: 'PUBLIC',
    status,
    registeredBy: secretaire.id,
    documents: [],
    decisions: [],
    assignments: [],
    createdAt: '2026-08-12T08:00:00Z',
    updatedAt: '2026-08-12T08:00:00Z',
  });

  it('limite l’administrateur à la configuration et aux habilitations', () => {
    assert.equal(can(securityAdmin, 'utilisateur.modifier'), true);
    assert.equal(can(securityAdmin, 'role.gerer'), true);
    assert.equal(can(securityAdmin, 'workflow.gerer'), true);
    assert.equal(can(securityAdmin, 'courrier.entrant.lire'), false);
    assert.equal(can(securityAdmin, 'dashboard.organisation.lire'), false);
    assert.equal(can(securityAdmin, 'audit.lire'), false);
  });

  it('ignore un droit direct métier accordé à l’administrateur', () => {
    const adminWithDirectBusinessAccess: UserProfile = {
      ...securityAdmin,
      directPermissions: [{
        permissionCode: 'courrier.entrant.lire', effect: 'ALLOW', scope: 'ORGANIZATION',
      }],
    };
    assert.equal(can(adminWithDirectBusinessAccess, 'courrier.entrant.lire'), false);
  });

  it('cache a la Directrice un courrier seulement enregistre', () => {
    assert.equal(canViewIncomingCourier(directrice, incoming('ENREGISTRE')), false);
  });

  it('montre a la Directrice un courrier explicitement transmis', () => {
    assert.equal(canViewIncomingCourier(directrice, incoming('A_EXAMINER')), true);
  });
});
