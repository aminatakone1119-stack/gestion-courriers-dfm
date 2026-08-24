# CHANGELOG.md

Toutes les modifications notables du projet sont consignées ici.

Le format suit les catégories : Ajouté, Modifié, Corrigé, Sécurité et Documentation.

## [Non publié] — 2026-08-21

### Modifié

- `ADMIN_SECURITE` est limité à la configuration, aux utilisateurs, aux rôles et aux droits.
- Sa navigation ne présente plus les modules courrier, pilotage, recherche, échéances ou archives.
- La page Administration permet désormais de consulter les rôles et de modifier leurs droits par domaine.

### Sécurité

- Les accès métier directs sont refusés dans le moteur RBAC et dans `has_permission` côté base.
- Les URL métier saisies directement redirigent l’Administrateur vers `/administration`.

## [0.5.2] — 2026-07-29

### Ajouté

- Administration réelle : liste / création / modification utilisateurs (Supabase Auth + profils).
- Réinitialisation mot de passe (`utilisateur.reinitialiser_mdp`) pour Admin + Super Admin + Directrice.
- Rôle `ADMIN_SECURITE` ; Super Admin **hors UI**, plafond **2**, script `yarn db:create-super-admin`.
- Directrice : droits métier équivalents Super Admin ; comptes Super Admin **invisibles / non modifiables** hors Super Admin.

### Sécurité

- Trigger SQL `enforce_max_super_admins` ; refus d’attribuer `SUPER_ADMIN` via Server Actions.
- Filtrage liste utilisateurs : Super Admin visibles uniquement par Super Admin.

## [0.5.1] — 2026-07-29

### Sécurité

- Buckets Storage : `allowed_mime_types` posés ; `file_size_limit` = null (pas de plafond).
- Validation upload par **type** (MIME + extension) uniquement — tailles 2 Mo / 15 Mo retirées.

### Ajouté

- `lib/upload-constraints.ts` (catalogue types documents / signatures).

## [0.5.0] — 2026-07-29

### Ajouté

- Phase 8 pilotage : recherche multicritère (`/recherche`), échéances (`/echeances`), archives (`/archives`), export CSV.
- Notifications persistées (`app_notifications` + sync `NotificationContext`).
- Dashboard : stats serveur (`getPilotageStatsAction`), raccourcis recherche / retards.
- Phase 9 : tests unitaires RBAC + mapping transitions (`yarn test`), checklist `docs/RECETTE_PHASE9.md`.
- Inventaire specs restantes : `docs/SPECS_RESTANTES.md`.

### Modifié

- Sidebar : liens Recherche, Échéances, Archives.

## [0.4.0] — 2026-07-29

### Ajouté

- Phase 7 MVP courriers sortants : numérotation `SORTANT`, enregistrement, modification, expédition, liaison entrant.
- Actions serveur + repository Supabase/mock ; UI `/courriers-sortants` branchée données réelles.
- RLS : permission `courrier.sortant.expedier` pour mise à jour statut.

## [0.3.1] — 2026-07-29

### Ajouté

- Unités organisationnelles chargées depuis Supabase (examen Directrice, profil).
- Profil : mise à jour `profiles` + upload signature bucket `signatures`.
- Viewer document réel (iframe PDF / image) sur `/a-examiner/[id]`.

## [0.3.0] — 2026-07-29

### Ajouté

- Fondation workflow versionné (Phase 6-lite) : tables `workflow_templates`, `workflow_steps`, `workflow_transitions`, `workflow_instances`.
- Circuit générique entrant publié + seed ; types de courrier liés au workflow.
- `TransitionService` + repository Supabase ; soumission Secrétariat via transition `TRANSMETTRE_EXAMEN`.
- Phase 4 : décisions Directrice (imputer / rejeter / classer / correction / signature) via transitions + side effects.
- Phase 5 : accusé / erreur / clôture d’affectation via transitions.
- Configuration UI : onglet Workflows (circuits, types, consignes) branché Supabase.

### Modifié

- Enregistrement entrant démarre une instance workflow figée (version).
- Pages `/a-examiner/[id]`, `/affectations`, `/configuration` branchées sur le moteur.

## [0.2.1] — 2026-07-28

### Ajouté

- Contexte global de notifications (`contexts/NotificationContext.tsx`) : toasts + inbox + cloche Header.
- Contexte Auth Supabase (`contexts/AuthContext.tsx`) + providers (`AppProviders`).
- Login réel `/login` (Supabase) ; seed comptes démo `yarn db:seed-users`.
- Middleware : routes protégées si Supabase configuré ; `/connexion` → `/login`.

### Corrigé

- Auth ne fonctionnait pas : 0 user Auth / 0 profil. Seed de 5 comptes + profils + rôles effectué.
- Header/Sidebar utilisent `useCurrentUser` / `signOut` Auth.

### À savoir

- Les **listes de courriers** restent encore sur `DfmStore` (localStorage) tant que les pages ne sont pas migrées vers le repository Supabase.
- Badge Header « Session Supabase » = identité réelle ; données métier mock = étape suivante.

## [0.2.0] — 2026-07-28

### Ajouté

- Schéma Supabase initial + RLS + seed (`supabase/migrations`, `supabase/seed.sql`).
- Clients Supabase SSR : browser, server, middleware, admin (`lib/supabase/*`).
- Moteur d’autorisation pur `can()` / `assertCan` (`lib/authorization/can.ts`).
- Ports domaine + repositories mock/supabase + factory (`core/`, `infrastructure/`).
- Page `/connexion` + Server Actions Auth.
- Endpoint diagnostic `GET /api/health/supabase`.
- Script `yarn db:apply` pour migrations si `DATABASE_URL` est défini.

### Modifié

- `DfmStore.hasPermission` délègue à `can()` (DENY > ALLOW > rôle).
- Sidebar : navigation admin/config basée sur permissions, plus sur `roleCode` hardcodé.
- AppShell : layout sans sidebar sur `/connexion`.

### Sécurité

- RLS activée sur les tables métier (filet) ; guards applicatifs obligatoires avant mutations.

### Notes

- Backend données reste `mock` par défaut pour ne pas bloquer la refonte UI Antigravity.
- Basculer avec `NEXT_PUBLIC_DFM_DATA_BACKEND=supabase` après migrations + comptes Auth.
- Migrations + seed appliqués sur le projet Supabase lié (`organizational_units` = 17, `permissions` = 41).

## [0.1.0] — 2026-07-28

### Ajouté

- Dossier initial de cahier des charges.
- Logique métier détaillée.
- Workflows générique, demande de stage et note de service.
- Modèle d’autorisation par permissions utilisateur.
- Référentiel issu de la fiche papier de traitement.
- Architecture Next.js + Supabase.
- Modèle logique des données.
- Roadmap, backlog et todo initiaux.
- Règles de développement et instructions agents IA.
- Exigences de sécurité, tests et recette.
- Prompt maître Google AI Studio.

### Décisions

- Les rôles sont des ensembles de permissions, pas des conditions codées en dur.
- Les permissions directes allow/deny et les scopes sont retenus.
- Le dashboard utilise un shell SPA persistant.
- Les workflows sont configurables et versionnés.
- La signature est considérée comme interne tant que sa portée juridique n’est pas validée.

### À valider

- Organigramme définitif.
- Numérotation.
- Liste des types de courrier.
- États et délais.
- Délégation et signature.
- Migration des données existantes.
