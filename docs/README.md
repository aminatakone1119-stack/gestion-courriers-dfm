# Dossier de cadrage — Application de gestion et de suivi des courriers

**Organisation cible :** Direction des Finances et du Matériel du Ministère du Travail, de la Fonction publique et du Dialogue social (DFM‑MTFPDS)  
**Nom de travail du produit :** DFM Courrier  
**Version documentaire :** 0.1.0 — cadrage initial  
**Statut :** exploitable pour validation métier et démarrage du développement

## 1. Finalité du dossier

Ce dossier transforme le contexte métier connu en un système documentaire vivant destiné à piloter le développement de l’application avec Next.js, Supabase et des assistants IA, notamment Google AI Studio.

Il ne considère pas le projet comme un simple CRUD. Il formalise le cycle de vie réel des courriers : réception, double identification, numérisation, examen par la Directrice, décision ou imputation, consignes, signature, transmission, accusé de réception, traitement, réponse, clôture, recherche et archivage.

## 2. Documents du dossier

| Fichier | Rôle |
|---|---|
| `CAHIER_DES_CHARGES.md` | Référence fonctionnelle et produit |
| `LOGIQUE_METIER.md` | Comportements, validations, erreurs et cas limites |
| `WORKFLOWS_COURRIERS.md` | Circuits configurables et exemples de traitement |
| `RBAC_PERMISSIONS.md` | Autorisations fondées sur les permissions utilisateur |
| `REFERENTIEL_FICHE_TRAITEMENT.md` | Transposition de la fiche papier dans l’application |
| `UI_UX_DESIGN_SYSTEM.md` | Structure SPA du dashboard et règles d’interface |
| `ARCHITECTURE.md` | Architecture logique et technique recommandée |
| `DATA_MODEL.md` | Modèle logique des données, sans figer le SQL |
| `ROADMAP.md` | Ordre macro du développement |
| `BACKLOG.md` | Épics, user stories et critères d’acceptation |
| `TODO.md` | Liste initiale des tâches exécutables |
| `SPECS_RESTANTES.md` | Inventaire post Phase 8–9 (priorités go-live) |
| `RECETTE_PHASE9.md` | Checklist smoke + parcours métier |
| `CHANGELOG.md` | Mémoire des évolutions documentaires et produit |
| `RULES.md` | Règles obligatoires de développement |
| `AGENT.md` | Instructions opérationnelles pour les assistants IA |
| `SECURITE_AUDIT.md` | Exigences de sécurité, audit et confidentialité |
| `TESTS_RECETTE.md` | Stratégie de tests et recette fonctionnelle |
| `QUESTIONS_A_VALIDER.md` | Zones d’ombre classées par priorité |
| `PROMPT_MASTER_GOOGLE_AI_STUDIO.md` | Prompt maître pour conduire le développement avec IA |

## 3. Ordre de lecture obligatoire

1. `CAHIER_DES_CHARGES.md`
2. `QUESTIONS_A_VALIDER.md`
3. `LOGIQUE_METIER.md`
4. `WORKFLOWS_COURRIERS.md`
5. `RBAC_PERMISSIONS.md`
6. `UI_UX_DESIGN_SYSTEM.md`
7. `ARCHITECTURE.md`
8. `DATA_MODEL.md`
9. `ROADMAP.md`
10. `TODO.md`
11. `RULES.md`
12. `AGENT.md`

## 4. Décisions déjà retenues

- Application web développée avec **Next.js + Supabase**.
- Dashboard avec une expérience **SPA**, dans un shell persistant : sidebar, header et zone principale.
- Sidebar de hauteur `100vh`, rétractable et adaptée au mobile.
- Header occupant toute la largeur disponible à droite de la sidebar.
- Palette principale : `#F6E6EF`, `#EC4887`, `#6971B0`, `#5AA5E4`, `#2F3A4C`.
- Contrôle d’accès basé sur les **permissions effectives de l’utilisateur**, pas sur des conditions codées uniquement à partir des rôles.
- Les rôles servent de modèles de permissions ; des autorisations ou interdictions directes peuvent être appliquées à un utilisateur.
- Développement fonctionnel priorisé : fondations d’accès, **Secrétariat**, **Directrice**, traitement par les unités, configuration des types et circuits, puis fonctions transversales.
- Les types de courrier, consignes, états et circuits doivent être configurables.
- La signature interne d’un utilisateur autorisé doit être gérée depuis son profil, protégée et auditée.
- La méthodologie documentaire continue est obligatoire : CDC, roadmap, todo, changelog, architecture, rules et agent.

## 5. Point de vigilance

Les documents contiennent des **hypothèses explicitement marquées**. Elles ne doivent pas être transformées en règles définitives avant validation des questions prioritaires de `QUESTIONS_A_VALIDER.md`.
