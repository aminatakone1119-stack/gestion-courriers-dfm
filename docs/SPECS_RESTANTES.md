# Specs restantes (après Phase 8–9 MVP)

Document de suivi post-implémentation. Complète `TODO.md` / `ROADMAP.md`.

## Fait (résumé)

- Auth + RBAC + schéma Supabase
- Phase 3 entrants (enregistrement, numérotation, soumission)
- Workflows versionnés + Configuration admin (Phase 6-lite)
- Phase 4/5 décisions, affectations, signature profil, viewer
- Phase 7 sortants (numérotation, lien, expédition)
- Phase 8 : recherche, échéances, archives, notifs DB, dashboard stats, export CSV
- Phase 9 : tests unitaires RBAC/transitions (`yarn test`), checklist recette

## Restant prioritaire (prod)

| ID | Sujet | Phase |
|----|--------|-------|
| AUTH-008 | Admin utilisateurs réel (création Auth + profils + rôles UI) | 2 |
| AUTH-005 | Délégations sans signature | 2 |
| SEC-002 | Brouillon entrant + correction avant transmission | 3 |
| DIR-008 | Gestion fine signature profil (révocation auditée) | 4 |
| DIR-010 | Dashboard Direction dédié | 4 |
| UNIT-007 | Tableau de bord par unité | 5 |
| WF-007/008 | Workflows Demande de stage / Note de service | 6 |
| OUT-006 | Génération programme de stage (modèle) | 7 |
| X-001+ | Vues sauvegardées recherche | 8 |
| SETUP-004/008 | Lint/format CI GitHub Actions | 1/9 |
| RECETTE | Campagne TESTS_RECETTE.md exécutée + PV | 9 |
| PROD | Comptes prod, formation, Netlify/env, sauvegarde | 10 |

## Questions P0 encore ouvertes

Voir `docs/QUESTIONS_A_VALIDER.md` (DOC-001…008) — à clôturer avant go-live.

## Phase 10 (prochaine après stabilisation)

1. Déploiement Netlify + variables
2. Comptes production (plus comptes démo)
3. Import initial référentiels validés
4. Formation Secrétariat / Directrice / Chefs d’unité
5. Support démarrage + indicateurs d’adoption
