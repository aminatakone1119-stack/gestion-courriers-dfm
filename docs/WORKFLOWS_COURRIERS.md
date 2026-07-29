# WORKFLOWS_COURRIERS.md

## 1. Objectif

Définir un moteur de workflow configurable permettant de traiter différents types de courriers sans coder chaque circuit dans les pages de l’application.

---

## 2. Principes

- Un type de courrier peut être associé à un workflow publié.
- Un workflow est versionné.
- Un courrier conserve la version du workflow appliquée lors de son démarrage.
- Une étape représente une intention métier, pas seulement un statut.
- Les transitions sont autorisées par conditions et permissions.
- Une action automatique doit laisser une trace lisible.
- Un workflow générique existe lorsqu’aucun circuit spécifique n’est défini.

---

## 3. Types d’étapes

- `REGISTRATION` : enregistrement et numérotation ;
- `REVIEW` : examen par une autorité ;
- `DECISION` : approbation, rejet, classement ou orientation ;
- `SIGNATURE` : signature ou visa ;
- `ASSIGNMENT` : affectation à une unité ou personne ;
- `ACKNOWLEDGEMENT` : confirmation de réception ;
- `TASK` : action métier à réaliser ;
- `DOCUMENT_GENERATION` : préparation d’un document ;
- `VALIDATION` : contrôle d’un résultat ;
- `DISPATCH` : transmission interne ou expédition externe ;
- `WAIT` : attente d’un événement ou complément ;
- `NOTIFICATION` : information simple ;
- `CLOSURE` : fin du traitement ;
- `ARCHIVE` : archivage.

---

## 4. Types de transitions

- action manuelle ;
- validation humaine ;
- condition sur donnée ;
- fin de toutes les tâches parallèles ;
- expiration d’un délai ;
- événement système ;
- action automatique autorisée.

Chaque transition précise :

- étape source et étape cible ;
- permission requise ;
- condition ;
- champs ou documents requis ;
- actions secondaires ;
- notification ;
- motif obligatoire éventuel.

---

## 5. Workflow générique d’un courrier entrant

1. **Brouillon** — Secrétariat.
2. **Enregistrement** — contrôle des données et numéro interne.
3. **Soumission à l’examen** — Directrice ou délégataire.
4. **Examen** — consultation et choix d’action.
5. Une des branches :
   - classement direct ;
   - rejet ;
   - signature puis retour ;
   - imputation à une ou plusieurs unités ;
   - retour pour correction.
6. **Retour au Secrétariat**.
7. **Transmission/Affectation**.
8. **Accusé de réception**.
9. **Traitement**.
10. **Validation ou réponse éventuelle**.
11. **Clôture**.
12. **Archivage**.

---

## 6. Workflow exemple — Demande de stage

### Données spécifiques proposées

- identité du demandeur ;
- établissement ;
- filière ;
- période demandée ;
- durée souhaitée ;
- documents joints ;
- unité d’accueil proposée ;
- décision ;
- durée retenue ;
- période retenue ;
- unité d’affectation.

Ces champs restent des hypothèses à valider avant implémentation.

### Étapes

1. Réception et enregistrement par le Secrétariat.
2. Examen par la Directrice.
3. Décision : `APPROUVEE` ou `REJETEE`.
4. Si rejet : motif, notification interne, clôture et archivage.
5. Si approbation : choix/validation de la durée et de l’unité.
6. Signature par la Directrice.
7. Retour au Secrétariat.
8. Préparation du programme de stage depuis un modèle.
9. Validation du programme si requise.
10. Transmission à l’unité d’accueil.
11. Confirmation de réception.
12. Clôture du dossier administratif ou suivi du stage, selon périmètre validé.

### Automatisations possibles

- proposer l’action `APPROUVER/REJETER` ;
- proposer le modèle de programme ;
- préremplir les informations connues ;
- notifier l’unité après validation ;
- créer une échéance de préparation du programme.

### Automatisations interdites par défaut

- décider automatiquement l’approbation ;
- appliquer automatiquement la signature ;
- choisir définitivement l’unité sans validation humaine.

---

## 7. Workflow exemple — Note de service sortante

1. Instruction de préparation par la Directrice.
2. Création du brouillon par le Secrétariat.
3. Rédaction et ajout des destinataires.
4. Soumission pour vérification.
5. Retour pour correction ou validation.
6. Signature par la Directrice.
7. Numérotation du courrier sortant.
8. Diffusion aux unités.
9. Confirmation de réception selon règle.
10. Clôture et archivage.

---

## 8. Actions issues de la fiche papier

Les actions suivantes doivent être créées comme référentiel initial configurable :

- M’en parler ;
- Pour élément de réponse ;
- Disposition à prendre ;
- À diffuser ;
- Pour attribution ;
- À remettre à l’intéressé(e) ;
- Urgent ;
- Pour information ;
- Pour exploitation ;
- À suivre ;
- Pour rendre compte ;
- Me rappeler ;
- À classer ;
- À corriger ;
- Étude ;
- Synthèse.

Elles ne doivent pas toutes devenir des statuts. Certaines sont :

- des consignes ;
- des priorités ;
- des demandes de résultat ;
- des actions de transmission ;
- des actions de clôture.

La modélisation doit donc séparer `état du courrier`, `consigne`, `tâche` et `priorité`.

---

## 9. Gestion des changements

- Un workflow en brouillon est librement modifiable par les utilisateurs autorisés.
- Un workflow publié est immuable ; une modification crée une nouvelle version.
- Une nouvelle version ne s’applique pas automatiquement aux dossiers en cours.
- Une migration manuelle de dossier exige justification, contrôle de compatibilité et audit.
- Un workflow archivé reste consultable pour l’historique.

---

## 10. Gestion des erreurs

Le moteur doit prévoir :

- étape sans responsable actif ;
- transition impossible ;
- donnée obligatoire manquante ;
- action automatique en échec ;
- modèle documentaire indisponible ;
- destinataire supprimé ou désactivé ;
- boucle de workflow ;
- tâche parallèle bloquée.

Un dossier en erreur doit apparaître dans une file administrative dédiée avec cause, dernière action réussie et possibilité de reprise contrôlée.
