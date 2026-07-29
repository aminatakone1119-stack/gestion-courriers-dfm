# REFERENTIEL_FICHE_TRAITEMENT.md

## 1. Objet

Ce document transpose dans le futur système les informations visibles sur la fiche papier « Fiche de traitement des courriers » fournie comme référence.

La fiche ne doit pas être reproduite comme un simple écran figé. Ses éléments doivent être transformés en données structurées et configurables.

---

## 2. En‑tête et identification

Champs visibles :

- année / numéro interne ;
- suffixe ou référence `DFM‑MTFPDS` ;
- date ;
- expéditeur ;
- type ;
- numéro d’origine ;
- date du courrier d’origine.

### Transposition

| Papier | Application |
|---|---|
| N° annuel | Numéro administratif généré par séquence |
| Date | Date de réception/enregistrement selon règle validée |
| Expéditeur | Entité ou personne expéditrice |
| Type | Type de courrier configurable |
| N° du courrier | Référence externe facultative |
| Date du courrier | Date portée sur le document |

---

## 3. Destinataires ou structures visibles

- La DFM ;
- Le DFM/Adjoint ;
- Division des Finances ;
  - Section Étude et Préparation du Budget ;
  - Section Exécution du Budget ;
- Division Approvisionnement et Marchés publics ;
  - Section Approvisionnement et Marchés publics ;
  - Section Marchés, Conventions et Baux ;
- Division Comptabilité‑Matières ;
  - Section Tenue des Documents de Mouvement et Certification ;
  - Section Tenue de la Comptabilité des Matériels en service et en Approvisionnement ;
  - Chargé des Fiches Casiers ;
- Centre de Documentation et d’Informatique ;
- Régie d’Avances ;
- Régie Spéciale ;
- Secrétariat Particulier.

### Décision de conception

Ces structures doivent être créées dans un organigramme configurable avec relation parent/enfant. La liste de la fiche sert de **jeu de données initial à vérifier**, pas de liste codée en dur.

---

## 4. Consignes visibles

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

### Classification fonctionnelle proposée

| Consigne | Nature probable |
|---|---|
| Urgent | Priorité |
| Me rappeler | Rappel/échéance |
| À suivre | Suivi obligatoire |
| Pour rendre compte | Résultat attendu |
| À diffuser | Tâche de diffusion |
| Pour information | Transmission sans traitement principal |
| À classer | Action de clôture/classement |
| À corriger | Retour pour correction |
| Pour attribution | Affectation |
| Étude / Synthèse / Élément de réponse | Tâche métier |

La classification définitive doit être validée. Une même consigne peut déclencher une tâche, une notification, une échéance ou une règle de clôture.

---

## 5. Observations

La fiche prévoit deux zones :

- observations DFM/Adjoint ;
- observations DFM.

### Transposition

Les observations doivent être enregistrées comme entrées chronologiques avec :

- auteur ;
- fonction ou unité au moment de la saisie ;
- date et heure ;
- contenu ;
- visibilité ;
- relation éventuelle avec une décision ou une consigne ;
- pièce jointe éventuelle.

Elles ne doivent pas être stockées dans deux grandes colonnes non historisées.

---

## 6. Écran cible recommandé

L’écran d’examen doit comporter :

1. panneau document avec zoom/prévisualisation ;
2. résumé des métadonnées ;
3. destinataires et unités ;
4. consignes sélectionnables ;
5. priorité et échéance ;
6. observations ;
7. décision ;
8. signature/visa si nécessaire ;
9. aperçu du résultat avant validation ;
10. historique du dossier.

---

## 7. Point à valider

La fiche montre plusieurs structures et consignes mais ne précise pas :

- lesquelles peuvent être sélectionnées simultanément ;
- si DFM et DFM/Adjoint examinent séquentiellement ou alternativement ;
- les délais associés ;
- les règles propres à chaque type ;
- la différence opérationnelle entre certaines consignes proches.

Ces éléments figurent dans `QUESTIONS_A_VALIDER.md`.
