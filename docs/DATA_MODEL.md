# DATA_MODEL.md

## 1. Objectif

Décrire le modèle logique du produit sans figer prématurément les tables SQL. Les noms pourront être adaptés lors de la modélisation physique.

---

## 2. Organisation et identité

### `UserProfile`

- identité liée à Supabase Auth ;
- nom, matricule éventuel, téléphone ;
- statut actif/inactif ;
- unité principale ;
- préférences ;
- date de dernière connexion.

### `OrganizationalUnit`

- nom ;
- code ;
- type : direction, division, section, régie, secrétariat ;
- unité parente ;
- responsable ;
- statut ;
- ordre d’affichage.

### `UserUnitMembership`

- utilisateur ;
- unité ;
- fonction ;
- principal ou secondaire ;
- période de validité.

---

## 3. Autorisation

### `Role`

- nom ;
- description ;
- statut ;
- rôle système ou personnalisable.

### `Permission`

- code stable ;
- domaine ;
- action ;
- description.

### `RolePermission`

- rôle ;
- permission ;
- périmètre par défaut.

### `UserRole`

- utilisateur ;
- rôle ;
- dates de validité ;
- unité éventuelle.

### `UserPermission`

- utilisateur ;
- permission ;
- effet allow/deny ;
- périmètre ;
- période ;
- motif ;
- attribué par.

### `Delegation`

- délégant ;
- délégataire ;
- permissions ;
- périmètre ;
- période ;
- statut ;
- motif.

---

## 4. Référentiels métier

### `CourierType`

- code ;
- libellé ;
- catégorie entrant/sortant/mixte ;
- description ;
- statut ;
- workflow par défaut ;
- schéma de champs complémentaires ;
- documents requis ;
- délai standard.

### `InstructionDefinition`

- code ;
- libellé ;
- catégorie : priorité, tâche, information, clôture, rappel ;
- description ;
- comportement par défaut ;
- statut.

### `StatusDefinition`

- code ;
- libellé ;
- niveau : courrier, affectation, tâche, document ;
- terminal ou non ;
- ordre et apparence.

### `NumberingSequence`

- type de séquence ;
- année ou période ;
- préfixe/suffixe ;
- prochain numéro ;
- format ;
- statut.

### `DocumentTemplate`

- nom ;
- type ;
- fichier ou contenu ;
- variables ;
- version ;
- statut.

---

## 5. Workflow

### `WorkflowTemplate`

- nom ;
- type de courrier ;
- version ;
- statut draft/published/archived ;
- date de publication ;
- auteur.

### `WorkflowStep`

- workflow ;
- code ;
- libellé ;
- type d’étape ;
- responsable ou règle de résolution ;
- ordre ou coordonnées logiques ;
- obligatoire ;
- configuration.

### `WorkflowTransition`

- étape source ;
- étape cible ;
- action ;
- permission ;
- condition ;
- validation ;
- actions secondaires.

### `WorkflowInstance`

- courrier ;
- workflow/version ;
- étape courante ;
- état ;
- date de début et fin.

### `WorkflowTask`

- instance ;
- étape ;
- responsable utilisateur/unité ;
- consigne ;
- échéance ;
- état ;
- résultat ;
- dates.

---

## 6. Courriers

### `Courier`

- identifiant technique ;
- direction entrant/sortant ;
- numéro interne ;
- référence externe ;
- date de réception ou d’envoi ;
- date du document ;
- expéditeur ;
- destinataire externe éventuel ;
- objet ;
- type ;
- priorité ;
- confidentialité ;
- état global ;
- workflow appliqué ;
- créateur ;
- unité d’origine ;
- date d’enregistrement ;
- date de clôture ;
- date d’archivage.

### `ExternalParty`

- type personne/organisation ;
- nom ;
- coordonnées ;
- références ;
- statut.

### `CourierRelation`

- courrier source ;
- courrier cible ;
- type de relation : réponse, pièce complémentaire, suite, annule/remplace, lié ;
- commentaire.

### `CourierTag`

- étiquette ou classification complémentaire.

---

## 7. Décisions, imputations et traitement

### `Review`

- courrier ;
- examinateur ;
- date de soumission ;
- date d’examen ;
- résultat ;
- observation ;
- version du document examinée.

### `Decision`

- revue ;
- type de décision ;
- motif ;
- priorité ;
- échéance ;
- auteur ;
- date.

### `DecisionInstruction`

- décision ;
- consigne ;
- texte complémentaire ;
- obligatoire ;
- résultat attendu.

### `Assignment`

- courrier ;
- décision ;
- unité destinataire ;
- utilisateur principal éventuel ;
- type principal/copie/collaboration ;
- état ;
- dates d’affectation, réception, début et fin ;
- échéance.

### `Acknowledgement`

- affectation ;
- utilisateur ;
- date ;
- résultat accepté/erreur ;
- observation.

### `ProcessingUpdate`

- affectation ou tâche ;
- auteur ;
- état ;
- progression ;
- commentaire ;
- date.

### `Observation`

- courrier, décision, affectation ou document ;
- auteur ;
- contenu ;
- visibilité ;
- date.

---

## 8. Documents

### `Document`

- courrier ;
- catégorie : original, pièce jointe, réponse, programme, preuve, version signée ;
- titre ;
- visibilité ;
- version courante.

### `DocumentVersion`

- document ;
- numéro de version ;
- chemin privé ;
- nom original ;
- type MIME ;
- taille ;
- hash ;
- auteur ;
- date ;
- statut ;
- dérivée de la version.

### `SignatureProfile`

- utilisateur ;
- version ;
- chemin privé ;
- hash ;
- statut active/revoked ;
- dates.

### `DocumentSignature`

- document/version source ;
- version signée ;
- signataire ;
- signature utilisée ;
- date ;
- position ;
- motif/qualité ;
- empreinte.

---

## 9. Notifications et audit

### `Notification`

- destinataire ;
- type ;
- ressource ;
- contenu ;
- priorité ;
- lu/non lu ;
- dates.

### `DomainEvent`

- type ;
- ressource ;
- données minimales ;
- statut de traitement ;
- date.

### `AuditLog`

- acteur ;
- action ;
- ressource ;
- résultat ;
- changements ou métadonnées non sensibles ;
- motif ;
- date ;
- contexte technique limité.

---

## 10. Contraintes logiques

- Numéro interne unique dans sa séquence.
- Workflow publié immuable.
- Une version signée est immuable.
- Une affectation terminée ne redevient active que par réouverture auditée.
- Une signature active par utilisateur si cette règle est retenue.
- Les suppressions métier sont logiques, sauf brouillons et fichiers temporaires.
- Les documents ne sont accessibles qu’à travers une vérification de permission.
- Les relations parent/enfant d’unités ne doivent pas créer de cycle.
