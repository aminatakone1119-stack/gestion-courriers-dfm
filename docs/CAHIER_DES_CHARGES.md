# CAHIER_DES_CHARGES.md

## 0. Identification du projet

| Élément | Valeur |
|---|---|
| Projet | Conception et développement d’une application web de gestion et de suivi des courriers |
| Organisation | DFM‑MTFPDS |
| Nom de travail | DFM Courrier |
| Stack imposée | Next.js + Supabase |
| Type de produit | Application métier web interne, responsive et évolutive |
| Version du document | 0.1.0 |
| Statut | Cadrage initial à valider |

---

## 1. Contexte

La DFM‑MTFPDS reçoit, produit, transmet et archive de nombreux courriers administratifs. Le processus actuel repose sur des documents papier, un registre physique, un fichier Excel, une fiche de traitement, des signatures de réception et des échanges directs entre les agents.

Lors de la réception d’un courrier entrant, le Secrétariat enregistre notamment :

- la date de réception ;
- un numéro interne attribué localement ;
- le numéro de référence de l’expéditeur lorsqu’il existe ;
- l’objet ;
- la date du courrier ;
- l’expéditeur ;
- le type de courrier.

Le courrier est ensuite transmis à la Directrice. Son intervention ne consiste pas seulement à choisir un destinataire. Selon la nature du document, elle peut l’orienter, donner des consignes, demander une réponse, approuver ou rejeter une demande, viser ou signer le document, demander un suivi ou transmettre pour information.

Le courrier revient ensuite au Secrétariat, qui exécute la suite administrative et le transmet à la structure concernée. Celle-ci signe généralement le registre pour confirmer la réception. Le suivi ultérieur reste principalement manuel.

---

## 2. Problème à résoudre

Le problème n’est pas l’absence totale d’enregistrement. Les courriers sont déjà inscrits sur plusieurs supports. Le problème principal est l’absence d’un système intégré couvrant l’ensemble du cycle de vie.

Les limites constatées ou raisonnablement déduites du processus sont :

- double saisie entre registre et Excel ;
- difficulté à connaître immédiatement l’emplacement et le responsable actuel d’un courrier ;
- suivi incomplet des décisions et consignes de la Directrice ;
- dépendance aux contacts directs pour connaître l’avancement ;
- difficulté à distinguer les courriers en attente, en retard, terminés ou bloqués ;
- absence d’historique centralisé et exploitable ;
- recherche lente dans les archives physiques ou les fichiers ;
- liaison difficile entre un courrier entrant et la réponse sortante correspondante ;
- faible automatisation des circuits répétitifs ;
- absence de statistiques fiables disponibles en temps réel.

---

## 3. Vision produit

Mettre en place une application métier qui centralise les courriers, représente fidèlement leurs circuits, réduit les tâches manuelles inutiles, rend chaque opération traçable et permet aux acteurs d’intervenir selon leurs permissions réelles.

Le système doit soutenir le fonctionnement administratif sans imposer un circuit unique à tous les courriers. Il doit permettre de configurer des traitements standards tout en conservant la possibilité d’une décision humaine, notamment celle de la Directrice.

---

## 4. Objectifs

### 4.1 Objectifs métier

- Digitaliser le processus de gestion des courriers.
- Réduire les doubles saisies et les recherches manuelles.
- Clarifier les responsabilités à chaque étape.
- Améliorer la traçabilité des décisions, transmissions et traitements.
- Réduire les délais de circulation et de traitement.
- Faciliter la supervision par la Directrice et le Secrétariat.
- Préserver une mémoire complète du dossier administratif.

### 4.2 Objectifs fonctionnels

- Enregistrer les courriers entrants et sortants.
- Distinguer le numéro interne du numéro d’origine.
- Associer les documents numérisés et pièces jointes.
- Transmettre un courrier à la Directrice pour examen.
- Gérer décisions, imputations, consignes, observations et signatures.
- Affecter un courrier à une ou plusieurs structures ou personnes.
- Enregistrer la réception par la structure destinataire.
- Suivre les actions attendues, réalisées, en retard ou bloquées.
- Relier les courriers entrants, réponses sortantes et documents produits.
- Rechercher et filtrer les dossiers.
- Configurer types, actions, états, délais et circuits.
- Générer des tableaux de bord, alertes, rapports et exports.
- Gérer les utilisateurs, unités, permissions et profils.
- Conserver un journal d’audit fiable.

### 4.3 Objectifs techniques

- Architecture modulaire et maintenable.
- Séparation claire des responsabilités.
- Sécurité par défaut et contrôle d’accès en profondeur.
- Validation stricte côté client et côté serveur.
- Composants UI réutilisables.
- Documentation continue synchronisée avec le code.
- Base permettant l’ajout futur de PWA, mobile, OCR, signature certifiée ou interconnexion.

---

## 5. Parties prenantes et utilisateurs

### 5.1 Acteurs métier identifiés

- Secrétaire / Service courrier ;
- Directrice de la DFM ;
- DFM/Adjoint ;
- Chef du Centre de Documentation et d’Informatique ;
- Chef de la Division Finances ;
- Chef de la Division Approvisionnements et Marchés publics ;
- Chef de la Division Comptabilité‑Matières ;
- Régisseur ;
- Secrétariat particulier ;
- responsables de sections et agents autorisés ;
- administrateur fonctionnel ou technique ;
- auditeur ou utilisateur en lecture seule, si validé.

La liste définitive des unités et sections doit être validée. L’application ne doit pas coder cette organisation en dur : les structures doivent être administrables.

### 5.2 Principe d’autorisation

Les rôles représentent des fonctions ou des modèles d’accès. Ils ne constituent pas l’unique source de décision.

L’accès effectif dépend :

1. des permissions accordées par le rôle ;
2. des permissions directement accordées à l’utilisateur ;
3. des permissions directement refusées à l’utilisateur ;
4. du périmètre de la permission : ses propres courriers, courriers assignés, unité, sous‑unités ou ensemble de l’organisation.

Une interdiction directe doit avoir priorité sur une autorisation héritée.

---

## 6. Processus actuel de référence

### 6.1 Courrier entrant

1. Réception au Secrétariat.
2. Enregistrement dans le registre physique et le fichier Excel.
3. Attribution d’un numéro interne ; conservation du numéro externe s’il existe.
4. Transmission à la Directrice.
5. Examen du courrier.
6. Décision directe, signature, imputation ou consignes selon le type.
7. Retour au Secrétariat.
8. Transmission à la structure ou réalisation d’une action demandée.
9. Signature de réception par la structure destinataire.
10. Traitement par la structure.
11. Suivi manuel par le Secrétariat.
12. Production éventuelle d’une réponse sortante.
13. Classement et archivage.

### 6.2 Exemple : demande de stage

1. La demande est reçue et enregistrée.
2. Elle est soumise à la Directrice.
3. La Directrice approuve ou rejette.
4. En cas d’approbation, elle signe et détermine ou valide la durée et la structure d’accueil.
5. Le Secrétariat prépare le programme de stage.
6. Le programme est transmis à la structure concernée.
7. La décision et les documents produits sont conservés dans le même dossier.

### 6.3 Exemple : note de service sortante

1. La Directrice demande la préparation d’une note.
2. Le Secrétariat rédige le document.
3. La Directrice vérifie et signe.
4. Le Secrétariat enregistre le courrier sortant.
5. La note est diffusée aux destinataires.
6. La réception peut être confirmée par chaque structure.

---

## 7. Processus cible

Le processus cible doit conserver les validations administratives nécessaires tout en supprimant les ruptures d’information.

### 7.1 Principes

- Un dossier numérique unique par courrier.
- Un identifiant technique immuable et un numéro administratif lisible.
- Une chronologie complète de toutes les actions.
- Des documents et versions rattachés au dossier.
- Des actions configurables selon le type de courrier.
- Des automatismes explicites, réversibles selon permission et auditables.
- Une intervention humaine obligatoire aux étapes sensibles.
- Aucun changement important sans auteur, date et motif.

### 7.2 Cycle de vie cible simplifié

`Brouillon → Enregistré → À examiner → Décision/Imputation → Retour Secrétariat → Affecté → Reçu → En traitement → En attente de validation/signature/réponse → Terminé → Archivé`

Des variantes doivent être possibles : rejet, annulation, classement direct, information simple, traitement parallèle, retour pour correction ou réouverture.

---

## 8. Périmètre fonctionnel

### 8.1 MVP obligatoire

#### A. Fondations organisationnelles et accès

- Authentification sécurisée.
- Gestion des utilisateurs et profils.
- Gestion des unités organisationnelles.
- Gestion des rôles comme ensembles de permissions.
- Attribution directe d’autorisations ou de refus à un utilisateur.
- Contrôle du périmètre de visibilité.
- Journalisation des actions sensibles.

#### B. Module Secrétariat — priorité fonctionnelle 1

- Création d’un brouillon de courrier entrant.
- Enregistrement définitif et numérotation.
- Saisie des métadonnées administratives.
- Ajout du document principal et des pièces jointes.
- Prévisualisation des PDF et images.
- Correction contrôlée avant transmission.
- Transmission à la Directrice.
- File d’attente et recherche des courriers.
- Réception du retour de la Directrice.
- Exécution et traçage de la transmission aux unités.
- Enregistrement ou confirmation de réception.
- Suivi des échéances et relances.

#### C. Module Directrice — priorité fonctionnelle 2

- Boîte de réception des courriers à examiner.
- Consultation du document et de ses métadonnées.
- Choix d’une décision : approuver, rejeter, signer, viser, classer, demander correction ou imputer.
- Sélection d’un ou plusieurs destinataires.
- Sélection de consignes configurées.
- Ajout de consignes libres et d’observations.
- Définition d’une priorité et d’une échéance.
- Signature interne d’un document autorisé.
- Retour au Secrétariat ou envoi direct selon permission et workflow.
- Tableau de suivi des courriers examinés et en attente.

#### D. Traitement par les unités

- Boîte des courriers assignés.
- Accusé de réception numérique.
- Acceptation, prise en charge ou signalement d’erreur d’affectation.
- Consultation des consignes et pièces.
- Mise à jour du statut et de l’avancement.
- Ajout d’observation ou preuve de traitement.
- Création d’une demande de complément, réponse ou validation.
- Réaffectation uniquement selon permission.
- Marquage comme terminé avec preuve ou commentaire obligatoire.

#### E. Types de courrier et circuits configurables

- Gestion des types de courrier.
- Circuit par défaut par type.
- Consignes proposées ou automatiques.
- Destinataire proposé ou automatique.
- Étapes obligatoires ou facultatives.
- Délais standards.
- Conditions de décision.
- Modèles documentaires associés.
- Activation, archivage et versionnement d’un workflow.
- Circuit générique de secours si aucun workflow spécifique n’est applicable.

#### F. Courriers sortants et relations

- Création d’un courrier sortant autonome ou lié à un entrant.
- Circuit brouillon, validation, signature, enregistrement et envoi.
- Numérotation distincte si validée.
- Liste des destinataires.
- Preuve ou statut d’expédition.
- Relation entre demande, réponse, note, programme ou pièce complémentaire.

#### G. Signature interne et profil

- Gestion du profil utilisateur.
- Téléversement ou création d’une signature par les utilisateurs autorisés.
- Activation, remplacement et révocation de la signature.
- Stockage privé.
- Application sur une version figée d’un document.
- Journal contenant signataire, date, version du document et empreinte.
- Interdiction d’utiliser la signature d’un autre utilisateur sans délégation formelle.

#### H. Recherche, tableaux de bord et rapports

- Recherche par numéro interne, référence externe, objet, expéditeur, type, période, état, unité ou responsable.
- Vues personnelles et par unité.
- Courriers à examiner, à traiter, en retard, terminés et archivés.
- Délais moyens et volumes par période/type/unité.
- Exports autorisés.

#### I. Notifications

- Notifications internes.
- Alertes d’affectation, retour, échéance, retard, demande de correction et signature requise.
- Préférences utilisateur limitées par les obligations métier.

### 8.2 Hors MVP ou à valider

- OCR automatique des documents ;
- signature électronique qualifiée juridiquement ;
- application mobile native ;
- fonctionnement hors ligne complet ;
- envoi SMS ou WhatsApp ;
- intégration avec un système national d’archivage ;
- reconnaissance et classement automatiques par IA ;
- scan par code‑barres ou QR sur les archives physiques ;
- parapheur électronique certifié ;
- portail externe pour les expéditeurs.

---

## 9. Règles métier majeures

1. Un courrier enregistré définitivement ne doit pas être supprimé physiquement par un utilisateur métier.
2. Une annulation exige une permission, un motif et une trace d’audit.
3. Le numéro interne est unique selon la règle de numérotation validée.
4. Le numéro externe est facultatif mais doit être conservé sans être confondu avec le numéro interne.
5. Le type de courrier doit être actif au moment de l’enregistrement.
6. Un courrier ne peut être transmis à la Directrice sans les champs et documents obligatoires.
7. Une décision de rejet, annulation, retour ou clôture doit comporter un motif lorsque la configuration l’exige.
8. Une affectation doit préciser au minimum un destinataire et une consigne ou un motif de transmission.
9. La réception par une unité doit être horodatée.
10. Un utilisateur ne voit et n’agit que dans le périmètre de ses permissions effectives.
11. Les boutons masqués par l’interface ne remplacent jamais le contrôle serveur et les politiques RLS.
12. Un workflow publié n’est pas modifié rétroactivement pour les dossiers déjà engagés ; ceux‑ci conservent la version appliquée.
13. Toute automatisation doit être explicable dans l’historique.
14. Une signature s’applique à une version figée du document ; toute modification ultérieure crée une nouvelle version nécessitant une nouvelle signature.
15. Le fichier original et la version signée doivent rester distinguables.
16. La signature d’un utilisateur est privée et non téléchargeable par défaut.
17. Un courrier terminé peut être rouvert uniquement avec permission et motif.
18. La relation entre courrier entrant et réponse sortante doit rester consultable dans les deux sens.
19. La clôture doit vérifier que les actions obligatoires du workflow sont terminées ou formellement contournées avec motif et permission.
20. Les données d’audit ne sont pas modifiables par les utilisateurs métier.

---

## 10. Exigences non fonctionnelles

### 10.1 Sécurité

- Authentification Supabase sécurisée.
- RLS sur les données sensibles.
- Contrôles d’autorisation côté serveur.
- Stockage privé des documents et signatures.
- URLs signées à durée limitée.
- Protection contre les uploads malveillants.
- Aucun secret dans le dépôt.
- Journalisation non sensible et utile.

### 10.2 Performance

- Pagination des listes.
- Recherche indexée sur les champs critiques.
- Chargement différé des documents lourds.
- Interface réactive sur les postes standards de l’organisation.
- Éviter les requêtes inutiles et le chargement global de toutes les données.

### 10.3 Disponibilité et sauvegarde

- Environnements séparés : développement, test/recette et production.
- Sauvegarde régulière de la base et stratégie de restauration documentée.
- Conservation des migrations Supabase dans Git.
- Supervision minimale des erreurs.

### 10.4 Maintenabilité

- TypeScript strict.
- Modules par domaine fonctionnel.
- Tests sur les règles critiques.
- Documentation vivante mise à jour à chaque évolution.
- Conventions de nommage stables.

### 10.5 UX et accessibilité

- Interface responsive et mobile first.
- Navigation clavier sur les opérations principales.
- Contrastes lisibles.
- États de chargement, vide, succès, erreur et accès refusé.
- Confirmation des actions irréversibles ou sensibles.
- Libellés administratifs clairs, sans jargon technique visible.

---

## 11. Conception de l’interface

L’espace authentifié utilise un shell persistant :

- sidebar `100vh`, largeur élargie d’environ 272 à 288 px ;
- sidebar réduite d’environ 72 à 88 px ;
- drawer mobile sous les points de rupture adaptés ;
- header sticky occupant `100%` de la largeur disponible du conteneur principal ;
- zone `main` flexible, seule zone métier changeant au fil de la navigation ;
- navigation client fluide pour une expérience SPA, sans imposer un rendu 100 % client à toute l’application.

Palette :

- fond doux : `#F6E6EF` ;
- accent rose : `#EC4887` ;
- violet‑bleu principal : `#6971B0` ;
- bleu information : `#5AA5E4` ;
- texte et navigation sombre : `#2F3A4C`.

Des nuances accessibles dérivées peuvent être ajoutées pour les états hover, focus, danger, succès et contraste.

---

## 12. Priorités de réalisation

| Priorité | Périmètre |
|---|---|
| P0 | Documentation, organisation, auth, modèle de permission, sécurité de base |
| P1 | Module Secrétariat et enregistrement des courriers entrants |
| P2 | Module Directrice, décision, imputation, consignes et signature interne |
| P3 | Réception et traitement par les unités |
| P4 | Types, états, actions et workflows configurables |
| P5 | Courriers sortants, réponses et relations documentaires |
| P6 | Recherche, notifications, tableaux de bord, rapports et archives |
| P7 | Optimisation, tests, recette, déploiement et évolutions |

---

## 13. Critères globaux de réussite

Le MVP est acceptable lorsque :

- un courrier entrant peut être enregistré avec ses deux références et son document ;
- il peut être soumis à la Directrice ;
- la Directrice peut décider, imputer, donner des consignes et signer si autorisée ;
- le Secrétariat peut transmettre la décision et suivre la réception ;
- une unité peut prendre en charge et renseigner le traitement ;
- le dossier conserve l’historique complet ;
- les permissions utilisateur sont respectées côté interface, serveur et base ;
- les types et workflows peuvent être configurés sans modification du code pour les cas prévus ;
- un courrier sortant peut être relié au courrier entrant ;
- les documents et signatures restent privés ;
- la recherche retrouve rapidement les dossiers ;
- les tests critiques et la recette sont validés.

---

## 14. Risques principaux

- Règles métier non formalisées selon les types de courrier.
- Ambiguïté sur les responsabilités du DFM/Adjoint.
- Confusion possible entre signature interne et signature légalement qualifiée.
- Sur‑automatisation d’un processus qui nécessite parfois une appréciation humaine.
- Migration historique depuis Excel ou registres non définie.
- Organisation et permissions susceptibles d’évoluer.
- Adoption utilisateur insuffisante si l’interface ajoute des étapes au lieu d’en retirer.
- Documents sensibles insuffisamment protégés.
- Dépendance à la qualité de la connexion si aucune stratégie dégradée n’est prévue.

---

## 15. Livrables

- Code source Next.js.
- Projet Supabase et migrations.
- Configuration des environnements.
- Documentation de cadrage et technique.
- Modèle de permissions.
- Workflows initiaux validés.
- Guide utilisateur.
- Guide administrateur.
- Plan de tests et rapport de recette.
- Procédure de déploiement, sauvegarde et restauration.
- Changelog de la version livrée.
