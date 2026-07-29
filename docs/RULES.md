# RULES.md

## 1. Règles absolues

1. Lire la documentation avant toute intervention.
2. Ne jamais inventer une règle métier silencieusement.
3. Ne jamais coder une fonctionnalité importante sans critères d’acceptation.
4. Ne jamais utiliser le rôle comme unique contrôle d’accès.
5. Ne jamais protéger une action sensible uniquement dans l’interface.
6. Ne jamais mettre un secret, mot de passe ou clé privée dans le code.
7. Ne jamais supprimer physiquement un courrier enregistré.
8. Ne jamais modifier un workflow publié ; créer une version.
9. Ne jamais modifier un document signé ; créer une nouvelle version.
10. Mettre à jour TODO et CHANGELOG après chaque tâche terminée.

---

## 2. SOLID et séparation des responsabilités

- **S** : un module ou composant a une responsabilité claire.
- **O** : les nouveaux types de traitement s’ajoutent par extension de workflow, pas par cascade de conditions.
- **L** : les implémentations de repositories et stratégies respectent leurs contrats.
- **I** : interfaces petites et orientées usage.
- **D** : les cas d’usage dépendent de ports, pas directement de détails Supabase lorsque cela apporte une valeur testable.

---

## 3. Conventions de code

- TypeScript strict.
- Noms explicites en anglais dans le code, libellés français dans l’UI.
- Pas d’abréviation obscure.
- Fichiers organisés par feature.
- Fonctions courtes et testables.
- Pas de logique métier critique dans JSX.
- Pas de `any` sans justification documentée.
- Erreurs métier typées.
- Dates stockées avec fuseau cohérent et affichées selon le contexte utilisateur.

---

## 4. Validation et erreurs

- Valider au serveur toutes les entrées.
- Appliquer les contraintes en base lorsque possible.
- Fournir des erreurs utilisateur compréhensibles.
- Ne pas exposer les détails SQL, stack traces ou secrets.
- Gérer chargement, vide, succès, erreur et accès refusé.
- Une erreur partielle ne doit pas laisser un dossier dans un état incohérent.

---

## 5. Base de données et migrations

- Toute modification de schéma passe par une migration versionnée.
- Pas de modification manuelle non documentée en production.
- Migrations réversibles ou plan de retour explicite.
- Index justifiés par les requêtes.
- Contraintes d’unicité et références étrangères.
- Données de seed séparées des données de production.
- RLS testée avec plusieurs profils.

---

## 6. Sécurité

- Principe du moindre privilège.
- Refus par défaut.
- Buckets privés pour documents et signatures.
- URLs signées courtes.
- Contrôle des fichiers par type réel, taille et extension.
- Journal d’audit en lecture seule pour les utilisateurs métier.
- Aucune signature d’un utilisateur accessible à un autre.
- Sessions sensibles éventuellement réauthentifiées avant signature.

---

## 7. Frontend

- Mobile first.
- Layout accessible et responsive.
- Server Components par défaut.
- Client Components seulement pour interaction nécessaire.
- Composants UI réutilisables, composants métier spécialisés.
- Pas de table illisible sur mobile.
- Actions sensibles avec confirmation et résumé.
- Les boutons dépendent des permissions effectives, mais le serveur revérifie.

---

## 8. Documentation continue

### Avant une feature

- vérifier le cahier des charges ;
- clarifier la logique métier ;
- ajouter ou préciser la tâche TODO ;
- définir critères de validation ;
- vérifier les impacts sur architecture, permissions et données.

### Après une feature

- exécuter tests, lint et typecheck ;
- mettre à jour TODO ;
- mettre à jour CHANGELOG ;
- modifier ARCHITECTURE ou DATA_MODEL si nécessaire ;
- documenter les décisions et limites ;
- ajouter les scénarios de recette.

---

## 9. Tests obligatoires

- Toute règle métier critique a un test unitaire.
- Toute migration sensible a un test d’intégration.
- Toute permission sensible a un test autorisé et un test refusé.
- Les parcours Secrétariat, Directrice et unité ont des tests E2E.
- Les correctifs de bug ajoutent un test de non‑régression.

---

## 10. Git et revue

- Une branche ou un changement cohérent par tâche.
- Commits descriptifs.
- Pas de gros mélange refactor + feature + migration sans raison.
- La revue vérifie métier, sécurité, UX, tests et documentation.
- Aucun déploiement si typecheck, tests critiques ou migrations échouent.
