# TESTS_RECETTE.md

## 1. Stratégie

- tests unitaires : règles métier pures ;
- tests d’intégration : base, RLS, storage, transactions ;
- tests E2E : parcours utilisateurs ;
- recette métier : validation par les futurs utilisateurs ;
- tests de sécurité : autorisations et documents.

---

## 2. Scénarios critiques

### TC‑001 — Enregistrement normal

- Saisir un courrier avec numéro externe.
- Ajouter un PDF.
- Confirmer.
- Vérifier le numéro interne unique et l’audit.

### TC‑002 — Enregistrement sans référence externe

- Le système accepte l’absence si autorisée.
- La distinction reste claire dans l’UI.

### TC‑003 — Concurrence de numérotation

- Deux utilisateurs enregistrent en même temps.
- Deux numéros distincts sont attribués.

### TC‑004 — Soumission incomplète

- Document obligatoire absent.
- La soumission est refusée avec message précis.

### TC‑005 — Imputation

- La Directrice choisit deux unités, des consignes et une échéance.
- Les affectations correctes sont créées après retour/validation du Secrétariat selon workflow.

### TC‑006 — Rejet

- Motif obligatoire.
- Le courrier suit la branche de rejet et reste consultable.

### TC‑007 — Signature

- Seule la propriétaire autorisée peut signer.
- Une nouvelle version est créée.
- Le fichier source reste intact.
- Hash et audit sont enregistrés.

### TC‑008 — Erreur d’affectation

- L’unité refuse avec motif.
- Le Secrétariat/Direction est notifié.
- Le dossier ne disparaît pas.

### TC‑009 — Permission directe refusée

- Un rôle autorise l’export.
- Un deny direct le refuse.
- UI, serveur et RLS bloquent l’action.

### TC‑010 — Workflow versionné

- Publier V1, démarrer un dossier.
- Publier V2.
- Le dossier initial reste sur V1.

### TC‑011 — Demande de stage approuvée

- Décision, signature, durée, unité, programme généré et transmission sont reliés.

### TC‑012 — Courrier sortant lié

- Créer une réponse depuis un entrant.
- Numéroter et expédier.
- Vérifier les liens bidirectionnels.

### TC‑013 — Recherche restreinte

- Un agent cherche un numéro appartenant à une autre unité.
- Aucun résultat ni fuite d’existence n’est révélé.

### TC‑014 — Réouverture

- Utilisateur non autorisé bloqué.
- Utilisateur autorisé fournit un motif.
- Historique conservé.

---

## 3. Recette par profil

### Secrétariat

- enregistrer ;
- corriger ;
- soumettre ;
- recevoir le retour ;
- transmettre ;
- suivre ;
- préparer un sortant.

### Directrice

- consulter ;
- décider ;
- imputer ;
- signer ;
- retourner ;
- superviser.

### Chef d’unité

- recevoir ;
- accuser ;
- répartir ;
- traiter ;
- rendre compte ;
- terminer.

### Administrateur

- utilisateurs ;
- permissions ;
- unités ;
- types ;
- workflows ;
- audit.

---

## 4. Critères de recette

- 0 anomalie bloquante.
- 0 faille connue de contrôle d’accès critique.
- Tous les scénarios P0/P1 réussis.
- Navigation et formulaires utilisables sur desktop et mobile cible.
- Temps de réponse acceptable sur données de volume réaliste.
- Guides disponibles.
- Sauvegarde/restauration testée.
