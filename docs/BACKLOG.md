# BACKLOG.md

## Légende

- P0 : indispensable au socle ou à la sécurité.
- P1 : MVP prioritaire.
- P2 : MVP secondaire.
- P3 : évolution.

---

## EPIC 1 — Authentification et organisation

### US‑001 — Connexion sécurisée — P0

En tant qu’utilisateur interne, je veux me connecter afin d’accéder à mon espace autorisé.

**Acceptation :** session protégée, compte inactif refusé, erreur générique, déconnexion, journal minimal.

### US‑002 — Organigramme configurable — P0

En tant qu’administrateur, je veux gérer les unités afin que l’application reflète l’organisation réelle.

**Acceptation :** parent/enfant, responsable, activation, absence de cycle, historique.

### US‑003 — Permissions directes — P0

En tant qu’administrateur sécurité, je veux accorder ou refuser une permission à un utilisateur indépendamment de son rôle.

**Acceptation :** allow/deny, scope, durée, motif, priorité du deny, audit.

---

## EPIC 2 — Secrétariat

### US‑010 — Enregistrer un courrier entrant — P1

**Acceptation :** deux références distinctes, type, expéditeur, objet, dates, document, numéro unique, audit.

### US‑011 — Détecter un doublon possible — P1

**Acceptation :** alerte sur similarité référence/expéditeur/date/objet, possibilité de poursuivre avec justification.

### US‑012 — Soumettre à la Directrice — P1

**Acceptation :** contrôle de complétude, version figée, notification et passage dans la boîte d’examen.

### US‑013 — Suivre les retours — P1

**Acceptation :** liste dédiée, décision lisible, actions restantes, confirmation de prise en compte.

### US‑014 — Tracer une transmission — P1

**Acceptation :** destinataire, date, mode, auteur, accusé de réception, observation.

---

## EPIC 3 — Directrice

### US‑020 — Examiner un courrier — P1

**Acceptation :** document et métadonnées sur le même écran, historique, décision disponible selon permission.

### US‑021 — Imputer avec consignes — P1

**Acceptation :** multi‑destinataires, consignes configurées, texte libre, priorité, échéance, validation des incompatibilités.

### US‑022 — Approuver ou rejeter — P1

**Acceptation :** motif obligatoire au rejet, historique, branche workflow correcte.

### US‑023 — Signer un document — P1

**Acceptation :** signature privée active, session vérifiée, version signée immuable, empreinte et audit.

### US‑024 — Retourner pour correction — P1

**Acceptation :** motif, notification, nouvelle version après correction, conservation de l’ancienne.

---

## EPIC 4 — Traitement par les unités

### US‑030 — Accuser réception — P1

**Acceptation :** date et utilisateur, acceptation ou erreur d’affectation, commentaire en cas d’erreur.

### US‑031 — Mettre à jour le traitement — P1

**Acceptation :** état, commentaire, pièce, progression, historique.

### US‑032 — Terminer une tâche — P1

**Acceptation :** exigences de preuve respectées, actions obligatoires terminées, notification au responsable.

### US‑033 — Répartir dans l’unité — P2

**Acceptation :** uniquement chef autorisé, conservation du responsable principal, audit.

---

## EPIC 5 — Workflows configurables

### US‑040 — Gérer les types de courrier — P1

**Acceptation :** statut, champs, documents requis, workflow par défaut, aucun impact rétroactif non contrôlé.

### US‑041 — Gérer les consignes — P1

**Acceptation :** classification, activation, comportement, affichage dans l’écran d’examen.

### US‑042 — Publier une version de workflow — P1

**Acceptation :** validation, immutabilité, version, audit, prévisualisation.

### US‑043 — Configurer une action automatique — P2

**Acceptation :** type limité, condition lisible, résultat audité, traitement de l’échec.

---

## EPIC 6 — Courriers sortants

### US‑050 — Préparer une réponse liée — P1

**Acceptation :** lien entrant/sortant, brouillon, document, validation, chronologie commune.

### US‑051 — Enregistrer et expédier — P1

**Acceptation :** numéro unique, destinataires, mode et preuve d’expédition, annulation auditée.

### US‑052 — Générer un programme de stage — P2

**Acceptation :** modèle, préremplissage, correction, validation et version finale.

---

## EPIC 7 — Pilotage

### US‑060 — Rechercher un courrier — P1

**Acceptation :** filtres combinés, résultats limités par permission, pagination, accès au dossier.

### US‑061 — Voir les retards — P1

**Acceptation :** définition de l’échéance, indicateur, filtre, relance.

### US‑062 — Tableau de bord Directrice — P2

**Acceptation :** volumes, à examiner, en retard, par type/unité, lien vers les dossiers.

### US‑063 — Exporter un rapport — P2

**Acceptation :** permission, filtres repris, données masquées si nécessaire, audit.

---

## EPIC 8 — Administration et qualité

### US‑070 — Consulter l’audit — P0

**Acceptation :** recherche par ressource/utilisateur/action/date, lecture seule, export limité.

### US‑071 — Gérer les signatures de profil — P1

**Acceptation :** ajout, prévisualisation, activation, révocation, confidentialité.

### US‑072 — Recevoir une notification — P1

**Acceptation :** événement pertinent, lecture, lien, regroupement raisonnable.

### US‑073 — Restaurer après incident — P0

**Acceptation :** procédure documentée et testée sur environnement non productif.
