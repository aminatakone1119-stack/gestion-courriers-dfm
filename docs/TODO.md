# TODO.md

## Règle d’utilisation

Chaque tâche doit avoir un identifiant, un responsable, des critères de validation et une trace dans le changelog lorsqu’elle est terminée.

---

## À valider avant développement

- [ ] `DOC-001` Répondre aux questions P0 de `QUESTIONS_A_VALIDER.md`.
- [ ] `DOC-002` Valider le nom officiel de l’application.
- [ ] `DOC-003` Valider l’organigramme initial et les sections.
- [ ] `DOC-004` Valider la règle de numérotation entrant/sortant.
- [ ] `DOC-005` Valider la portée juridique de la signature interne.
- [ ] `DOC-006` Valider les workflows générique, demande de stage et note de service.
- [ ] `DOC-007` Valider les états métier finaux.
- [ ] `DOC-008` Valider les canaux de notification du MVP.

---

## Fondations

- [x] `SETUP-001` Initialiser Next.js avec TypeScript strict.
- [x] `SETUP-002` Créer les projets Supabase de développement et recette. _(projet lié via .env.local — appliquer migrations)_
- [x] `SETUP-003` Configurer variables d’environnement et secrets. _(.env.example enrichi)_
- [ ] `SETUP-004` Mettre en place lint, format, typecheck et tests. _(tests `yarn test` OK ; CI encore ouverte)_
- [x] `SETUP-005` Créer la structure modulaire. _(core/ + infrastructure/ + lib/authorization — à étendre)_
- [x] `SETUP-006` Construire le shell sidebar/header/main. _(en cours refonte thème clair Antigravity)_
- [ ] `SETUP-007` Implémenter le design system et les composants de base. _(Antigravity)_
- [ ] `SETUP-008` Mettre en place la CI.

---

## Organisation et permissions

- [x] `AUTH-001` Implémenter authentification et profil. _(page /connexion + middleware session — profils SQL à lier)_
- [x] `AUTH-002` Implémenter unités et rattachements. _(table + seed ; UI admin mock existante)_
- [x] `AUTH-003` Implémenter rôles et catalogue de permissions. _(SQL seed + ROLE_PERMISSION_MAP)_
- [x] `AUTH-004` Implémenter permissions directes allow/deny et scopes. _(moteur can() + tables SQL ; UI admin à finaliser Antigravity)_
- [ ] `AUTH-005` Implémenter délégations sans signature dans un premier temps.
- [x] `AUTH-006` Créer guards serveur. _(assertCan + MockCourierRepository ; Server Actions Auth)_
- [x] `AUTH-007` Créer politiques RLS et tests de non‑contournement. _(RLS SQL posées ; tests automatisés encore à écrire)_
- [ ] `AUTH-008` Créer écran d’administration des accès. _(prototype mock — enrichissement Antigravity)_

---

## Module Secrétariat

- [ ] `SEC-001` Modéliser courrier, expéditeur et séquence.
- [ ] `SEC-002` Créer brouillon entrant.
- [ ] `SEC-003` Créer formulaire et validations.
- [ ] `SEC-004` Gérer upload et version du document principal.
- [ ] `SEC-005` Implémenter numérotation atomique.
- [ ] `SEC-006` Détecter les doublons probables.
- [ ] `SEC-007` Enregistrer définitivement.
- [ ] `SEC-008` Créer liste, filtres et détail.
- [ ] `SEC-009` Soumettre à la Direction.
- [ ] `SEC-010` Créer dashboard Secrétariat.

---

## Module Directrice

- [x] `DIR-001` Créer file « À examiner ». _(Supabase)_
- [ ] `DIR-002` Intégrer viewer du document. _(URL signée partielle)_
- [x] `DIR-003` Implémenter décision et imputation. _(via transitions)_
- [x] `DIR-004` Ajouter consignes initiales de la fiche.
- [ ] `DIR-005` Gérer multi‑destinataires et modes d’affectation. _(multi-unités OK)_
- [x] `DIR-006` Gérer priorité, échéance et observations.
- [x] `DIR-007` Implémenter retour pour correction.
- [ ] `DIR-008` Implémenter gestion de signature du profil.
- [x] `DIR-009` Générer une version signée avec audit. _(métadonnée VERSION_SIGNEE)_
- [ ] `DIR-010` Créer dashboard Direction.

---

## Traitement par les unités

- [x] `UNIT-001` Créer affectations.
- [x] `UNIT-002` Implémenter accusé de réception.
- [x] `UNIT-003` Signaler erreur d’affectation.
- [x] `UNIT-004` Implémenter prise en charge et états.
- [ ] `UNIT-005` Ajouter observations et pièces de traitement. _(nom fichier MVP)_
- [x] `UNIT-006` Implémenter clôture avec règles.
- [ ] `UNIT-007` Créer tableau par unité.

---

## Workflows et référentiels

- [x] `WF-001` CRUD des types de courrier. _(Configuration Supabase)_
- [x] `WF-002` CRUD des consignes. _(Configuration Supabase)_
- [x] `WF-003` Modèle de workflow versionné.
- [x] `WF-004` Moteur de transitions. _(TransitionService)_
- [x] `WF-005` Écran de configuration simple. _(WorkflowConfigPanel)_
- [x] `WF-006` Workflow générique entrant. _(seed publié)_
- [ ] `WF-007` Workflow demande de stage.
- [ ] `WF-008` Workflow note de service.
- [ ] `WF-009` Gestion des erreurs et reprise.

---

## Courriers sortants

- [x] `OUT-001` Créer brouillon sortant. _(enregistrement numéroté ENREGISTRE)_
- [x] `OUT-002` Lier entrant et sortant.
- [ ] `OUT-003` Circuit validation/signature. _(signature à l’expédition si profil actif)_
- [x] `OUT-004` Numérotation sortante. _(séquence SORTANT)_
- [x] `OUT-005` Enregistrer expédition et preuve.
- [ ] `OUT-006` Générer programme de stage depuis modèle.

---

## Transversal

- [x] `X-001` Recherche multicritère. _(/recherche + export CSV)_
- [x] `X-002` Notifications internes. _(DB + localStorage fallback)_
- [x] `X-003` Gestion des échéances et retards. _(/echeances)_
- [ ] `X-004` Journal d’audit consultable.
- [x] `X-005` Archives. _(/archives)_
- [x] `X-006` Rapports et exports. _(export CSV recherche + KPIs dashboard)_
- [ ] `X-007` Sauvegarde/restauration.

---

## Qualité et livraison

- [x] `QA-001` Tests unitaires des permissions. _(`yarn test`)_
- [x] `QA-002` Tests unitaires des transitions. _(mapping décisions)_
- [ ] `QA-003` Tests d’intégration numérotation.
- [ ] `QA-004` Tests d’intégration signature.
- [ ] `QA-005` E2E Secrétariat.
- [ ] `QA-006` E2E Directrice.
- [ ] `QA-007` E2E unité.
- [ ] `QA-008` Audit de sécurité RLS.
- [ ] `QA-009` Recette utilisateurs. _(checklist `docs/RECETTE_PHASE9.md`)_
- [ ] `QA-010` Guides et formation.

> Voir aussi `docs/SPECS_RESTANTES.md` pour la priorisation post Phase 8–9.
