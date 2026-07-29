# ARCHITECTURE.md

## 1. Décision d’architecture

Application Next.js utilisant Supabase pour l’authentification, PostgreSQL, Storage et les fonctions nécessaires. L’architecture recommandée est **modulaire par domaine**, avec séparation entre présentation, cas d’usage, règles métier et infrastructure.

Une Clean Architecture académique complète serait excessive pour le MVP. En revanche, ses principes utiles sont retenus : dépendances orientées vers le métier, interfaces explicites, code testable et indépendance relative de l’UI.

---

## 2. Blocs du système

1. **Interface web Next.js**
   - espace d’authentification ;
   - dashboard interne ;
   - routes et layouts ;
   - composants métier.

2. **Couche application**
   - cas d’usage : enregistrer, soumettre, imputer, affecter, signer, clôturer ;
   - orchestration des règles ;
   - transactions métier.

3. **Domaine**
   - règles de numérotation ;
   - transitions de workflow ;
   - calcul des permissions effectives ;
   - invariants documentaires ;
   - règles de signature.

4. **Infrastructure Supabase**
   - PostgreSQL ;
   - Auth ;
   - Storage privé ;
   - RLS ;
   - fonctions SQL/RPC ou Edge Functions pour opérations atomiques ;
   - Realtime seulement pour les usages justifiés.

5. **Observabilité et exploitation**
   - suivi des erreurs ;
   - journal d’audit métier ;
   - logs techniques non sensibles ;
   - sauvegarde et restauration.

---

## 3. Structure recommandée

```txt
src/
  app/
    (auth)/
      connexion/
      mot-de-passe-oublie/
    (dashboard)/
      layout.tsx
      tableau-de-bord/
      courriers-entrants/
      courriers-sortants/
      a-examiner/
      affectations/
      archives/
      rapports/
      configuration/
      administration/
      parametres/

  features/
    auth/
    users/
    organization/
    permissions/
    incoming-mail/
    outgoing-mail/
    documents/
    review/
    assignments/
    processing/
    workflows/
    signatures/
    notifications/
    search/
    reporting/
    audit/

  core/
    domain/
      entities/
      value-objects/
      policies/
      errors/
    application/
      use-cases/
      ports/

  infrastructure/
    supabase/
      client/
      server/
      repositories/
      mappers/
    storage/
    pdf/
    notifications/

  components/
    ui/
    layout/
    shared/

  lib/
    validation/
    authorization/
    formatting/
    constants/

  types/
  tests/

supabase/
  migrations/
  seed.sql
  functions/

docs/
```

---

## 4. Règles de dépendance

- Les pages appellent des cas d’usage, pas directement des requêtes dispersées.
- Les composants UI ne contiennent pas les règles de workflow.
- La couche domaine ne dépend pas de React ni de Supabase.
- Les repositories adaptent les données Supabase aux objets métier.
- Les politiques d’autorisation sont réutilisées côté serveur.
- Les règles critiques sont testables sans navigateur.

---

## 5. Patterns recommandés

### Use Case / Application Service

Pour chaque action métier importante :

- `RegisterIncomingCourier`
- `SubmitCourierForReview`
- `ReviewAndDecideCourier`
- `CreateAssignmentsFromDecision`
- `AcknowledgeAssignment`
- `CompleteProcessingTask`
- `ApplyInternalSignature`
- `RegisterOutgoingCourier`

### Repository

Centraliser l’accès aux entités sans masquer les capacités utiles de PostgreSQL.

### Strategy

Appliquer des comportements différents par type d’étape ou d’automatisation.

### State machine / Workflow engine

Gérer les transitions autorisées sans multiplier les conditions dans l’interface.

### Policy

Évaluer les permissions effectives et le contexte de la ressource.

### Factory

Générer un dossier, une tâche ou un document à partir d’un type/workflow lorsque cela simplifie réellement le code.

### Outbox/event pattern simplifié

Pour les notifications et actions secondaires : enregistrer l’événement métier dans la même transaction, puis le traiter de manière fiable.

---

## 6. Choix Next.js

- App Router.
- Server Components par défaut.
- Client Components pour formulaires interactifs, viewer, drawer et états locaux.
- Server Actions ou Route Handlers selon le besoin, sans mélanger les deux sans convention.
- Layout persistant pour l’expérience SPA.
- Validation serveur obligatoire.
- Cache désactivé ou invalidé explicitement pour les données métier sensibles.

---

## 7. Choix Supabase

### Auth

- comptes internes ;
- désactivation logique des profils ;
- MFA à envisager pour les comptes à fort privilège ;
- récupération de mot de passe contrôlée.

### PostgreSQL

- contraintes et index ;
- transactions atomiques pour numérotation et changements d’état ;
- fonctions sécurisées pour les opérations complexes si nécessaire.

### RLS

- lecture limitée par périmètre ;
- écriture limitée par permission et état ;
- éviter les politiques trop complexes impossibles à auditer ;
- préférer des fonctions SQL stables pour le calcul de contexte lorsque justifié.

### Storage

Buckets privés séparés :

- documents entrants ;
- documents sortants ;
- signatures ;
- modèles ;
- preuves de traitement.

---

## 8. Transactions critiques

Doivent être atomiques :

- consommation d’un numéro ;
- enregistrement définitif du courrier ;
- décision + historique + tâches créées ;
- publication d’un workflow ;
- application de signature + version document + audit ;
- clôture du courrier ;
- annulation ou réouverture.

---

## 9. Gestion des documents

- Document logique séparé de ses versions.
- Hash du fichier par version.
- Original conservé.
- Métadonnées : type MIME, taille, auteur, date, visibilité.
- Scan antivirus ou contrôle externe à prévoir selon environnement.
- Prévisualisation par URL signée.
- Aucun nom de fichier utilisateur utilisé directement comme chemin de stockage.

---

## 10. Workflow engine

Le moteur doit être piloté par données, mais pas devenir un constructeur visuel complexe dès le MVP.

### MVP recommandé

- formulaires d’administration pour types, étapes simples, transitions et actions ;
- types d’étapes prédéfinis ;
- conditions limitées et contrôlées ;
- versionnement ;
- prévisualisation du circuit ;
- validation avant publication.

### Évolution

- éditeur graphique ;
- règles conditionnelles avancées ;
- sous‑workflows ;
- simulation.

---

## 11. Gestion d’état frontend

- État serveur géré par les mécanismes Next.js et requêtes ciblées.
- État local React pour formulaires et interactions.
- Bibliothèque globale uniquement si un besoin transverse réel apparaît.
- Ne pas stocker les permissions ou données sensibles uniquement dans un store client.

---

## 12. Qualité

- TypeScript strict.
- Validation par schémas partagés côté serveur/client lorsque pertinent.
- Lint, format, typecheck et tests dans la CI.
- Tests unitaires des règles métier.
- Tests d’intégration des actions Supabase critiques.
- Tests E2E des parcours Secrétariat et Directrice.

---

## 13. Déploiement

Environnements :

- local ;
- recette/staging ;
- production.

Chaque environnement possède :

- projet Supabase distinct ou isolation formellement maîtrisée ;
- variables d’environnement propres ;
- stockage séparé ;
- utilisateurs de test identifiés ;
- migrations appliquées par pipeline contrôlé.
