# SECURITE_AUDIT.md

## 1. Données sensibles

- contenu des courriers ;
- pièces administratives ;
- décisions et observations ;
- signatures ;
- données d’identité des utilisateurs ;
- journaux d’action ;
- éventuelles données personnelles des expéditeurs.

Toutes sont privées par défaut.

---

## 2. Menaces prioritaires

- utilisateur lisant un courrier hors de son périmètre ;
- élévation de privilège par modification frontend ;
- usage d’une signature sans consentement ;
- lien de document partagé durablement ;
- upload malveillant ;
- suppression ou falsification de l’historique ;
- doublon de numéro par concurrence ;
- fuite via logs ou exports ;
- compte à fort privilège compromis ;
- mauvaise configuration RLS.

---

## 3. Contrôles requis

### Authentification

- politiques de mot de passe ;
- expiration/révocation des sessions selon besoin ;
- MFA recommandé pour Directrice et administrateurs ;
- désactivation immédiate des comptes sortants ;
- réauthentification avant signature si validée.

### Autorisation

- permissions effectives calculées au serveur ;
- RLS ;
- scopes ;
- délégations datées ;
- refus par défaut ;
- tests négatifs.

### Documents

- buckets privés ;
- URLs signées ;
- noms de chemin non prédictibles ;
- validation MIME et taille ;
- antivirus ou service de scan selon infrastructure ;
- métadonnées nettoyées si nécessaire ;
- limites de téléchargement et export.

### Signature

- bucket distinct ;
- accès propriétaire seulement ;
- journal de chaque usage ;
- empreinte de la version source et signée ;
- impossibilité de modifier la version signée ;
- révocation et délégation.

### Audit

- append‑only au niveau applicatif ;
- pas de données secrètes dans les logs ;
- acteur, action, ressource, date, résultat, motif ;
- accès restreint ;
- export audité.

---

## 4. RLS à tester

Scénarios minimum :

- Secrétariat peut créer mais pas décider.
- Directrice peut examiner mais pas gérer les utilisateurs sans permission directe.
- Chef d’unité voit les courriers de son unité, pas ceux d’une autre.
- Agent voit seulement ses affectations si scope `ASSIGNED`.
- Permission directe `DENY` bloque une autorisation de rôle.
- Utilisateur inactif ne lit rien.
- URL de fichier expirée devient inutilisable.
- Signature d’un autre utilisateur inaccessible.
- Audit non modifiable.

---

## 5. Sauvegarde et restauration

- fréquence à valider selon criticité ;
- sauvegarde base et stockage ;
- chiffrement ;
- contrôle d’accès aux sauvegardes ;
- test périodique de restauration ;
- RPO/RTO à définir ;
- procédure d’incident documentée.

---

## 6. Conservation et confidentialité

Les durées de conservation des courriers, pièces, audit et signatures doivent être validées avec l’organisation. Le logiciel ne doit pas imposer une suppression automatique avant cette validation.

---

## 7. Revue avant production

- revue de toutes les politiques RLS ;
- inventaire des secrets ;
- test des rôles et permissions directes ;
- test des exports ;
- test d’accès aux fichiers ;
- test des comptes désactivés ;
- test de restauration ;
- revue des journaux ;
- suppression des données de démonstration ;
- validation des mentions et responsabilités liées à la signature.
