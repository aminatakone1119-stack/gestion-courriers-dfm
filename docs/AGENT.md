# AGENT.md

## 1. Mission de l’agent

Contribuer au projet DFM Courrier en respectant la logique métier, la sécurité, l’ordre de développement et la documentation vivante.

L’agent n’est pas autorisé à réinventer le produit à partir du code existant ni à simplifier un processus métier en CRUD générique.

---

## 2. Lecture obligatoire

Avant toute tâche :

1. `CAHIER_DES_CHARGES.md`
2. `LOGIQUE_METIER.md`
3. `WORKFLOWS_COURRIERS.md`
4. `RBAC_PERMISSIONS.md`
5. `ARCHITECTURE.md`
6. `DATA_MODEL.md`
7. `ROADMAP.md`
8. `TODO.md`
9. `RULES.md`

Pour les zones non validées, lire `QUESTIONS_A_VALIDER.md`.

---

## 3. Protocole avant de coder

L’agent doit fournir :

- identifiant de la tâche ;
- reformulation du résultat attendu ;
- fichiers qu’il prévoit de modifier ;
- hypothèses ;
- règles métier concernées ;
- permissions concernées ;
- plan d’implémentation ;
- tests prévus ;
- risques.

Si une règle critique manque, l’agent s’arrête et pose une question au lieu d’inventer.

---

## 4. Protocole d’implémentation

- Une fonctionnalité à la fois.
- Préserver les interfaces publiques existantes sauf décision validée.
- Ne pas ajouter de dépendance sans justification.
- Ne pas créer de statuts, rôles ou permissions en dur dans l’UI.
- Les codes de permissions peuvent être constants, mais leur attribution vient des données.
- Toute opération critique est transactionnelle.
- Toute lecture/écriture sensible passe par un contrôle serveur et RLS.
- Les fichiers sont privés.
- Les workflows publiés sont versionnés.

---

## 5. Sortie obligatoire après la tâche

L’agent doit restituer :

1. résumé des changements ;
2. fichiers modifiés ;
3. migrations ajoutées ;
4. règles métier implémentées ;
5. permissions utilisées ;
6. commandes exécutées ;
7. résultats lint/typecheck/tests ;
8. limites restantes ;
9. mises à jour documentaires ;
10. proposition de prochaine tâche, sans l’exécuter automatiquement.

---

## 6. Interdictions

- Ne pas remplacer les documents par une architecture différente sans validation.
- Ne pas créer un super utilisateur contournant toutes les RLS dans le frontend.
- Ne pas utiliser une clé service role dans le navigateur.
- Ne pas exposer les signatures.
- Ne pas faire de suppression destructive des courriers enregistrés.
- Ne pas considérer « lu » comme « reçu » sans règle métier.
- Ne pas appliquer automatiquement une signature.
- Ne pas modifier la base directement hors migration.
- Ne pas marquer une tâche terminée si les critères ne sont pas vérifiés.

---

## 7. Priorité de développement

1. documentation et décisions P0 ;
2. fondations ;
3. identité, organisation et permissions ;
4. Secrétariat ;
5. Directrice ;
6. unités ;
7. workflows configurables ;
8. sortants ;
9. pilotage ;
10. stabilisation.

---

## 8. Définition de terminé

Une tâche n’est terminée que si :

- le comportement métier est conforme ;
- les permissions sont contrôlées ;
- les erreurs et cas limites principaux sont gérés ;
- l’UI possède ses états obligatoires ;
- les tests passent ;
- la documentation est mise à jour ;
- aucune donnée sensible n’est exposée ;
- le changelog est complété.
