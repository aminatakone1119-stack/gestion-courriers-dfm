/**
 * Phase 9 — tests unitaires (Node test runner + strip-types).
 * yarn test
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { can, evaluatePermission } from '../lib/authorization/can.ts';
import { resolveActionCodeForDecision } from '../core/application/decision-action-map.ts';
import { canViewIncomingCourier } from '../lib/courier-visibility.ts';
import type { Courier, UserProfile } from '../lib/types.ts';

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

describe('RBAC can()', () => {
  it('autorise le secrétariat à créer un entrant', () => {
    assert.equal(can(secretaire, 'courrier.entrant.creer'), true);
  });

  it('refuse l’examen Directrice au secrétariat', () => {
    assert.equal(can(secretaire, 'courrier.examiner'), false);
  });

  it('autorise la Directrice aux actions d’administration', () => {
    assert.equal(can(directrice, 'utilisateur.creer'), true);
    assert.equal(can(directrice, 'utilisateur.reinitialiser_mdp'), true);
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

  it('cache a la Directrice un courrier seulement enregistre', () => {
    assert.equal(canViewIncomingCourier(directrice, incoming('ENREGISTRE')), false);
  });

  it('montre a la Directrice un courrier explicitement transmis', () => {
    assert.equal(canViewIncomingCourier(directrice, incoming('A_EXAMINER')), true);
  });
});
