# ROADMAP.md

## Principe

L’ordre suit les dépendances techniques tout en respectant la priorité métier demandée : Secrétariat, Directrice, unités, puis configuration avancée et pilotage.

---

## Phase 0 — Validation du cadrage

### Objectifs

- répondre aux questions P0 ;
- valider le périmètre MVP ;
- valider l’organigramme, les acteurs et les circuits prioritaires ;
- choisir le nom officiel du produit.

### Sortie

Cahier des charges version 1.0 validé.

---

## Phase 1 — Fondations du projet

### Contenu

- initialisation Next.js ;
- configuration Supabase ;
- environnements ;
- CI ;
- design system ;
- shell dashboard ;
- gestion des erreurs ;
- conventions et documentation.

### Critère de fin

Application vide mais déployable, sécurisée et conforme aux règles du projet.

---

## Phase 2 — Identité, organisation et permissions

### Contenu

- authentification ;
- profils ;
- unités ;
- rôles ;
- permissions directes allow/deny ;
- scopes ;
- guards serveur et RLS ;
- audit de base.

### Critère de fin

Les utilisateurs de test ne peuvent voir et exécuter que les actions autorisées.

---

## Phase 3 — Secrétariat : gestion des courriers entrants

### Contenu

- formulaire d’enregistrement ;
- séquence de numérotation ;
- documents et pièces ;
- brouillon/correction ;
- liste, recherche et détail ;
- soumission à la Directrice ;
- tableau opérationnel du Secrétariat.

### Critère de fin

Un courrier réel peut être enregistré, numéroté, documenté et soumis sans recourir à Excel pour ce parcours de test.

---

## Phase 4 — Directrice : examen, décision et signature

### Contenu

- boîte à examiner ;
- viewer document ;
- décision/imputation ;
- consignes de la fiche ;
- destinataires ;
- priorité/échéance ;
- observations ;
- signature interne ;
- retour au Secrétariat.

### Critère de fin

La Directrice peut traiter un courrier générique et une demande de stage de bout en bout jusqu’au retour.

---

## Phase 5 — Transmission et traitement par les unités

### Contenu

- affectations ;
- accusé de réception ;
- prise en charge ;
- mises à jour ;
- documents de travail ;
- erreur d’affectation ;
- clôture d’une tâche ;
- tableaux par unité.

### Critère de fin

Le parcours Secrétariat → Directrice → Unité → fin de traitement est entièrement traçable.

---

## Phase 6 — Configuration des types et workflows

### Contenu

- types de courrier ;
- consignes ;
- étapes et transitions ;
- versionnement ;
- règles simples ;
- délais ;
- automatisations contrôlées ;
- workflow demande de stage ;
- workflow générique.

### Critère de fin

Un administrateur fonctionnel peut modifier un circuit prévu sans modifier le code.

---

## Phase 7 — Courriers sortants et documents générés

### Contenu

- brouillon sortant ;
- validation et signature ;
- numérotation ;
- expédition ;
- réponses liées ;
- modèle de programme de stage ;
- note de service.

### Critère de fin

Une réponse ou note sortante peut être produite, signée, enregistrée et reliée au dossier d’origine.

---

## Phase 8 — Recherche, notifications et pilotage

### Contenu

- recherche multicritère ;
- vues sauvegardées si utile ;
- notifications ;
- échéances et retards ;
- tableaux de bord ;
- rapports ;
- exports ;
- archives.

### Critère de fin

Les responsables peuvent retrouver, suivre et mesurer les courriers sans reconstruction manuelle.

---

## Phase 9 — Stabilisation et recette

### Contenu

- tests unitaires, intégration et E2E ;
- revue RLS ;
- tests des permissions ;
- accessibilité ;
- performance ;
- sauvegarde/restauration ;
- correction des anomalies ;
- recette utilisateur.

### Critère de fin

Tous les scénarios critiques sont validés et les anomalies bloquantes sont corrigées.

---

## Phase 10 — Mise en production et accompagnement

### Contenu

- déploiement ;
- comptes et permissions de production ;
- import initial validé ;
- formation ;
- guides ;
- support de démarrage ;
- suivi des indicateurs d’adoption.

---

## Évolutions possibles

- PWA et mode dégradé ;
- OCR ;
- signature certifiée ;
- portail externe ;
- application mobile ;
- IA de classification ;
- codes QR pour archives physiques ;
- intégrations interministérielles.
