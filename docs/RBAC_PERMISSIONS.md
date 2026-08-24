# RBAC_PERMISSIONS.md

## 1. Modèle retenu

Le système utilise un contrôle d’accès **centré sur les permissions effectives de l’utilisateur**.

Les rôles restent utiles comme ensembles de permissions par défaut, mais le code ne doit pas contenir des règles du type :

```ts
if (user.role === "directrice") { /* autoriser */ }
```

La vérification doit porter sur une permission explicite et son périmètre :

```ts
can(user, "courrier.examiner", { scope: "organisation" })
```

---

## 2. Sources de permissions

1. Permissions héritées du ou des rôles.
2. Permissions accordées directement à l’utilisateur.
3. Permissions refusées directement à l’utilisateur.
4. Contexte : unité, affectation, propriété, délégation, état du dossier.

### Priorité recommandée

`refus direct > autorisation directe > autorisation par rôle > refus implicite`

Par défaut, tout ce qui n’est pas autorisé est refusé.

---

## 3. Périmètres

Une permission peut être limitée à :

- `OWN` : éléments créés par l’utilisateur ;
- `ASSIGNED` : courriers ou tâches assignés ;
- `UNIT` : unité principale ;
- `UNIT_TREE` : unité et sous‑unités ;
- `ORGANIZATION` : toute la DFM ;
- `SPECIFIC` : liste déterminée de ressources ou unités.

Le périmètre fait partie de la décision d’accès. Une même permission peut être accordée avec plusieurs périmètres.

---

## 4. Rôles fonctionnels initiaux

Ces rôles sont des modèles à valider :

- `SUPER_ADMIN` ;
- `ADMIN_SECURITE` ;
- `SECRETAIRE_COURRIER` ;
- `DIRECTRICE` ;
- `CHEF_UNITE` ;
- `AGENT_TRAITEMENT` ;
- `AUDITEUR_LECTURE`.

### Périmètre strict de `ADMIN_SECURITE`

L’Administrateur est limité à la configuration de l’application et à la gestion
des utilisateurs, rôles et droits. Il ne peut consulter ni manipuler les
courriers, affectations, échéances, archives, notifications métier, données de
pilotage ou journal d’audit. Cette limite s’applique également aux permissions
directes : une autorisation métier directe ne peut pas élargir ce rôle.

Les divisions et sections ne doivent pas être des rôles. Elles sont des unités organisationnelles auxquelles les utilisateurs sont rattachés.

---

## 5. Catalogue initial de permissions

### Administration

- `utilisateur.lire`
- `utilisateur.creer`
- `utilisateur.modifier`
- `utilisateur.desactiver`
- `role.lire`
- `role.gerer`
- `permission.attribuer`
- `unite.lire`
- `unite.gerer`
- `parametre.gerer`

### Courriers entrants

- `courrier.entrant.lire`
- `courrier.entrant.creer`
- `courrier.entrant.modifier_brouillon`
- `courrier.entrant.corriger_enregistre`
- `courrier.entrant.enregistrer`
- `courrier.entrant.annuler`
- `courrier.entrant.transmettre_examen`
- `courrier.entrant.exporter`

### Examen et direction

- `courrier.examiner`
- `courrier.decider`
- `courrier.imputer`
- `courrier.retourner_correction`
- `courrier.definir_echeance`
- `courrier.classer_directement`
- `courrier.reouvrir`

### Affectation et traitement

- `affectation.creer`
- `affectation.accuser_reception`
- `affectation.prendre_en_charge`
- `affectation.signaler_erreur`
- `affectation.reaffecter`
- `traitement.mettre_a_jour`
- `traitement.ajouter_document`
- `traitement.terminer`
- `traitement.valider`

### Courriers sortants

- `courrier.sortant.lire`
- `courrier.sortant.creer`
- `courrier.sortant.modifier_brouillon`
- `courrier.sortant.soumettre`
- `courrier.sortant.valider`
- `courrier.sortant.enregistrer`
- `courrier.sortant.expedier`
- `courrier.sortant.annuler`

### Documents et signature

- `document.lire`
- `document.ajouter`
- `document.nouvelle_version`
- `document.telecharger`
- `document.supprimer_brouillon`
- `signature.gerer_propre`
- `signature.appliquer`
- `signature.deleguer`
- `signature.auditer`

### Configuration métier

- `type_courrier.lire`
- `type_courrier.gerer`
- `consigne.lire`
- `consigne.gerer`
- `workflow.lire`
- `workflow.creer`
- `workflow.publier`
- `workflow.archiver`
- `modele_document.gerer`
- `sequence.gerer`

### Pilotage

- `dashboard.personnel.lire`
- `dashboard.unite.lire`
- `dashboard.organisation.lire`
- `rapport.generer`
- `audit.lire`
- `audit.exporter`

---

## 6. Exemples de permissions par rôle

### Secrétariat

- créer et enregistrer les courriers entrants ;
- joindre les documents ;
- soumettre à la Direction ;
- recevoir les retours ;
- créer les affectations décidées ;
- suivre les transmissions ;
- préparer les courriers sortants ;
- rechercher selon périmètre organisationnel ;
- sans droit implicite de modifier une décision de la Directrice.

### Directrice

- lire les courriers soumis ;
- examiner, décider, imputer, définir des consignes et échéances ;
- signer si la permission et la signature active existent ;
- consulter les tableaux organisationnels ;
- gérer son profil et sa signature ;
- sans droit automatique de gérer tous les utilisateurs, sauf attribution explicite.

### Chef d’unité

- lire les courriers affectés à son unité ;
- accuser réception ;
- répartir le travail au sein de l’unité si autorisé ;
- renseigner l’avancement ;
- terminer ou soumettre à validation ;
- consulter le tableau de son unité.

### Super administrateur

- gérer utilisateurs, rôles, permissions, unités et paramètres techniques ;
- ne doit pas pouvoir appliquer la signature personnelle d’un autre utilisateur ;
- son accès aux documents sensibles doit être justifié et audité.

---

## 7. Permissions directes

### Cas d’usage

- autoriser temporairement un agent à examiner un type précis de courrier ;
- retirer à un chef d’unité la permission d’exporter ;
- donner à un utilisateur une lecture inter‑unités ;

### Champs nécessaires

- utilisateur ;
- permission ;
- effet `ALLOW` ou `DENY` ;
- périmètre ;
- date de début ;
- date de fin éventuelle ;
- motif ;
- attribué par ;
- date d’attribution.

---

## 8. Délégation

Une délégation est distincte d’une permission permanente.

Elle doit préciser :

- délégant ;
- délégataire ;
- permissions déléguées ;
- périmètre ;
- période ;
- motif ;
- restrictions ;
- révocation.

La délégation de signature doit être validée juridiquement et fonctionnellement avant activation.

---

## 9. Contrôle technique

Chaque action sensible doit être contrôlée à trois niveaux :

1. interface : visibilité et état du bouton ;
2. serveur : politique d’autorisation avant l’usage métier ;
3. Supabase : RLS ou fonction sécurisée pour empêcher le contournement.

Aucune donnée sensible ne doit être protégée uniquement par le frontend.
