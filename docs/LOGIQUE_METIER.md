# LOGIQUE_METIER.md

## 1. Objet

Ce document décrit le comportement attendu des fonctionnalités critiques. Il complète le cahier des charges en précisant les validations, cas limites, permissions, traces et impacts UI/backend.

---

## 2. Enregistrement d’un courrier entrant

### Finalité
Créer le dossier numérique de référence dès la réception du document.

### Acteur principal
Secrétariat ou utilisateur possédant `courrier.entrant.creer`.

### Déroulement normal

1. L’utilisateur crée un brouillon.
2. Il saisit la date de réception, l’expéditeur, l’objet, la date du courrier, le type et la référence externe éventuelle.
3. Le système prépare le prochain numéro interne sans le consommer définitivement tant que l’enregistrement n’est pas confirmé.
4. L’utilisateur ajoute le document principal et les pièces jointes.
5. Le système valide les champs et fichiers.
6. L’utilisateur confirme l’enregistrement.
7. Le numéro interne est attribué de manière atomique.
8. Un événement d’audit est créé.
9. Le courrier passe à l’état `ENREGISTRE`.

### Validations

- Date de réception obligatoire et non incohérente avec les règles validées.
- Objet obligatoire avec longueur minimale et maximale.
- Expéditeur obligatoire.
- Type actif obligatoire.
- Numéro externe facultatif ; unicité éventuelle à valider par expéditeur et année.
- Document principal obligatoire ou facultatif selon décision métier.
- Types et tailles de fichiers autorisés.

### Cas limites

- Deux secrétaires enregistrent simultanément : la séquence ne doit produire aucun doublon.
- Un même courrier est saisi deux fois : proposer une alerte de doublon, sans blocage aveugle.
- Le courrier n’a ni numéro externe ni date lisible : permettre la saisie contrôlée d’une valeur absente avec motif.
- Le type réel n’est pas connu : utiliser un type générique autorisé, puis reclassification auditée.
- La connexion est perdue avant confirmation : conserver le brouillon localement seulement si la stratégie est validée ; sinon avertir clairement.

### Modification et suppression

- Brouillon : modifiable ou supprimable par son auteur selon permission.
- Enregistré mais non transmis : correction avec historique.
- Après transmission : champs administratifs critiques verrouillés ; correction par procédure dédiée avec motif.
- Suppression physique interdite après enregistrement définitif.

### Audit

Créer au minimum : `DRAFT_CREATED`, `COURIER_REGISTERED`, `METADATA_UPDATED`, `DOCUMENT_ADDED`, `COURIER_CANCELLED`.

---

## 3. Soumission à la Directrice

### Finalité
Transmettre le dossier complet à l’autorité chargée de l’examen.

### Règles

- Le courrier doit être enregistré et complet.
- Le destinataire d’examen est déterminé par le workflow : Directrice, DFM/Adjoint ou délégataire autorisé.
- La soumission verrouille la version examinée du document.
- Le système enregistre la date de soumission et l’auteur.
- Une notification est créée.

### Erreurs

- Absence d’examinateur actif : bloquer et orienter vers l’administrateur.
- Workflow invalide : ne pas soumettre ; conserver le dossier en état d’erreur explicite.
- Document manquant : afficher la liste précise des éléments requis.

---

## 4. Examen, décision et imputation

### Finalité
Permettre à la Directrice d’indiquer la suite administrative appropriée.

### Possibilités

- approuver ;
- rejeter ;
- signer ou viser ;
- classer ;
- retourner pour correction ;
- imputer à une ou plusieurs unités/personnes ;
- sélectionner une ou plusieurs consignes ;
- ajouter une observation ;
- définir priorité, échéance et obligation de compte rendu ;
- déléguer lorsque la règle et la permission l’autorisent.

### Règles

- Une imputation comporte un destinataire et au moins une instruction ou un motif.
- Un rejet comporte un motif.
- Une signature ne peut être appliquée que sur une version figée.
- Les actions proposées par le type de courrier restent modifiables si l’examinateur possède la permission correspondante.
- Une automatisation exécutée sans intervention doit être identifiée comme telle dans l’historique.
- Les décisions incompatibles doivent être bloquées, par exemple `REJETE` et `AFFECTE` dans une même décision, sauf workflow explicitement conçu.

### Traitement multi‑destinataires

Le système doit supporter, après validation :

- parallèle : chaque unité reçoit en même temps ;
- principal + copies pour information ;
- séquentiel : la deuxième étape commence après la première ;
- collaboration : une unité pilote et d’autres contribuent.

### Cas limites

- Destinataire inactif entre sélection et validation.
- Directrice absente et délégation expirée.
- Workflow modifié pendant l’examen : utiliser la version attachée au dossier.
- Correction demandée après signature : nouvelle version obligatoire.

---

## 5. Retour au Secrétariat

### Finalité
Permettre au Secrétariat d’exécuter la décision prise.

### Comportement

- Une file `Retours de la Direction` présente la décision, les destinataires, consignes, documents et échéances.
- L’utilisateur confirme qu’il a pris connaissance.
- Il réalise ou confirme les actions de transmission prévues.
- Une transmission physique peut être consignée avec date, personne ou unité, observation et preuve éventuelle.
- Une transmission numérique génère les affectations et notifications.

### Règles

- Le Secrétariat ne modifie pas la décision de la Directrice sans permission et trace explicite.
- Une erreur d’imputation est retournée via un flux de correction, jamais effacée silencieusement.
- Le statut global dépend des affectations créées et non d’une simple action visuelle.

---

## 6. Accusé de réception et prise en charge

### Finalité
Remplacer ou compléter la signature du registre par une confirmation traçable.

### Comportement

- Le destinataire voit le courrier dans sa boîte.
- Il accuse réception.
- Il peut accepter la prise en charge ou signaler une erreur d’affectation.
- Date, utilisateur, unité et terminal sont journalisés selon les règles de confidentialité.

### Règles

- La lecture de la notification ne vaut pas automatiquement accusé de réception.
- L’accusé de réception peut être effectué par une personne habilitée au nom de l’unité.
- Une erreur d’affectation exige un commentaire.
- Le délai de traitement peut commencer à l’affectation ou à la réception : décision à valider.

---

## 7. Traitement par une unité

### Finalité
Suivre l’exécution des consignes jusqu’à la preuve de réalisation.

### Actions possibles

- démarrer le traitement ;
- ajouter une observation ;
- demander un complément ;
- joindre un document de travail ;
- proposer une réponse ;
- demander validation ou signature ;
- rendre compte ;
- transférer ou collaborer selon permission ;
- terminer la tâche.

### Règles

- Les consignes obligatoires ne peuvent être ignorées sans autorisation et motif.
- Une unité ne peut modifier les documents d’origine.
- Les pièces de travail ont des versions et niveaux de visibilité.
- La clôture d’une affectation exige un résultat, un commentaire ou une preuve selon configuration.
- Le responsable principal conserve la responsabilité tant qu’un transfert n’est pas accepté.

### États recommandés d’une affectation

`ASSIGNEE`, `RECUE`, `EN_COURS`, `EN_ATTENTE_COMPLEMENT`, `EN_ATTENTE_VALIDATION`, `TERMINEE`, `REJETEE_ERREUR_AFFECTATION`, `ANNULEE`.

---

## 8. Types de courrier et automatisation

### Finalité
Réduire les tâches répétitives sans rigidifier le processus.

### Configuration possible par type

- métadonnées obligatoires ;
- documents requis ;
- circuit initial ;
- décision attendue ;
- consignes proposées ;
- destinataires proposés ;
- délai standard ;
- modèle de document ;
- conditions ;
- actions automatiques ;
- règles de clôture.

### Niveaux d’automatisation

1. **Suggestion** : l’application préremplit, l’utilisateur valide.
2. **Automatique avec contrôle** : l’action s’exécute et apparaît dans une file de vérification.
3. **Automatique sans intervention** : réservé aux opérations non sensibles et entièrement auditables.

### Interdictions

- Ne jamais appliquer automatiquement une signature personnelle.
- Ne jamais approuver ou rejeter une demande au nom de la Directrice sans règle formellement validée.
- Ne jamais contourner une étape obligatoire sans trace et permission.

---

## 9. Signature interne

### Finalité
Permettre un visa ou une signature numérique interne sur les documents autorisés.

### Gestion du profil

- Ajouter une signature : dessin, image ou fichier selon formats autorisés.
- Prévisualiser.
- Activer une version.
- Révoquer une version.
- Consulter son historique d’utilisation.

### Application

1. L’utilisateur ouvre une version figée du document.
2. Il choisit l’action de signature.
3. Le système vérifie permission, identité, session récente et signature active.
4. L’utilisateur confirme.
5. Une version signée est générée.
6. Le système enregistre empreinte du fichier, signataire, date, position et signature utilisée.

### Règles de sécurité

- La signature est stockée dans un espace privé.
- Son URL brute n’est jamais exposée durablement.
- L’utilisateur ne peut pas télécharger la signature d’un autre.
- Toute délégation a une période et un périmètre.
- Une signature révoquée reste identifiable sur les documents déjà signés mais ne peut plus être appliquée.

### Limite

Cette fonctionnalité constitue une signature ou un visa interne tant qu’une solution légalement qualifiée n’a pas été intégrée et validée juridiquement.

---

## 10. Courrier sortant et réponse

### Déroulement

1. Création d’un brouillon autonome ou depuis un courrier entrant.
2. Rédaction et ajout du document.
3. Validation interne.
4. Signature si nécessaire.
5. Enregistrement et attribution du numéro sortant.
6. Expédition.
7. Enregistrement de la preuve ou du statut d’envoi.
8. Liaison avec les courriers et documents associés.

### Règles

- Un courrier sortant lié hérite d’un lien, pas nécessairement de toutes les données du courrier entrant.
- Une réponse peut concerner plusieurs courriers si cette règle est validée.
- L’expédition peut être physique ou numérique.
- Une annulation après numérotation conserve le numéro et le motif.

---

## 11. Recherche et consultation

### Règles

- Les résultats respectent le périmètre de lecture de l’utilisateur.
- Les documents sensibles ne sont pas indexés en texte intégral sans décision explicite.
- Les filtres peuvent être combinés.
- Les archives restent consultables selon permission.
- Les exports appliquent les mêmes permissions que l’écran.

---

## 12. Notifications et relances

### Événements minimum

- courrier soumis à examen ;
- courrier retourné au Secrétariat ;
- nouvelle affectation ;
- échéance proche ;
- retard ;
- demande de correction ou complément ;
- signature ou validation requise ;
- traitement terminé ;
- workflow en erreur.

### Anti‑bruit

- Regrouper les notifications similaires.
- Prévoir des préférences, sans permettre de désactiver les alertes obligatoires.
- Éviter les emails pour chaque micro‑action.

---

## 13. Archivage et réouverture

- L’archivage ne supprime pas le dossier.
- Un dossier archivé est en lecture seule pour les utilisateurs métier.
- Une réouverture exige permission et motif.
- Les règles de conservation légale doivent être validées séparément.
