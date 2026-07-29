# UI_UX_DESIGN_SYSTEM.md

## 1. Direction visuelle

L’interface doit inspirer sérieux administratif, clarté, rapidité et traçabilité. Elle doit éviter l’apparence d’un ancien logiciel dense ou d’un simple tableau Excel transposé.

Palette fournie :

| Usage | Couleur |
|---|---|
| Fond doux / surfaces secondaires | `#F6E6EF` |
| Accent identitaire | `#EC4887` |
| Couleur principale interactive | `#6971B0` |
| Information / liens / graphiques | `#5AA5E4` |
| Navigation et texte sombre | `#2F3A4C` |

Des nuances dérivées et des couleurs sémantiques sont nécessaires : succès, avertissement, danger, bordures et focus. Elles doivent respecter le contraste ; la palette ne doit pas être utilisée mécaniquement.

---

## 2. Shell du dashboard

### Desktop

```txt
┌──────────── Sidebar ────────────┬──────────────── Header ────────────────┐
│ hauteur 100vh                   │ largeur 100 % de l’espace disponible   │
│ 272–288 px déployée             ├────────────────────────────────────────┤
│ 72–88 px réduite                │                                        │
│ navigation persistante          │             Main content               │
│                                 │      zone métier qui change             │
└─────────────────────────────────┴────────────────────────────────────────┘
```

### Règles de layout

- Conteneur racine en `display: flex`.
- Sidebar sticky ou fixed selon validation, avec hauteur `100dvh`.
- Conteneur droit `flex: 1; min-width: 0`.
- Header sticky, largeur automatique du conteneur droit, jamais `100vw`.
- Main content avec scroll maîtrisé et largeur maximale adaptée aux écrans.
- Rétractation animée courte, sans déplacement brutal.
- État de la sidebar mémorisé pour l’utilisateur.

### Mobile et tablette

- Sidebar remplacée par un drawer.
- Header conserve recherche, notifications, menu de profil et bouton d’ouverture.
- Actions principales accessibles sans survol.
- Tableaux transformés en cartes ou listes condensées lorsque nécessaire.

---

## 3. Expérience SPA avec Next.js

Le dashboard doit donner une expérience SPA grâce à :

- layout persistant ;
- navigation client ;
- chargements par segment ;
- composants skeleton ;
- conservation raisonnable des filtres ;
- absence de rechargement complet entre les pages internes.

Cela n’impose pas de rendre toute l’application côté client. Les Server Components restent privilégiés lorsque pertinents, avec Client Components uniquement pour l’interaction.

---

## 4. Navigation recommandée

- Tableau de bord
- Courriers entrants
- Courriers sortants
- À examiner
- Mes affectations
- Suivi et retards
- Archives
- Rapports
- Configuration métier
  - Types de courrier
  - Consignes
  - Workflows
  - Modèles de document
  - Numérotation
- Administration
  - Utilisateurs
  - Rôles et permissions
  - Unités
  - Audit
- Paramètres du profil

La navigation visible dépend des permissions effectives.

---

## 5. Pages prioritaires

### Secrétariat

- dashboard opérationnel ;
- liste des courriers entrants ;
- formulaire d’enregistrement ;
- détail du dossier ;
- file des courriers à transmettre ;
- retours de la Direction ;
- transmissions et accusés de réception ;
- courriers en retard.

### Directrice

- boîte « À examiner » ;
- écran d’examen avec document et panneau de décision ;
- courriers retournés ou en attente ;
- suivi des décisions ;
- gestion de signature dans le profil.

### Unités

- boîte des affectations ;
- détail et consignes ;
- mise à jour du traitement ;
- documents de réponse ;
- tableau de l’unité.

---

## 6. Composants structurants

- `AppShell`
- `Sidebar`
- `Header`
- `PermissionGate`
- `PageHeader`
- `DataTable`
- `FilterBar`
- `StatusBadge`
- `PriorityBadge`
- `CourierTimeline`
- `DocumentViewer`
- `DecisionPanel`
- `InstructionSelector`
- `AssignmentPicker`
- `DeadlineField`
- `SignatureDialog`
- `AuditDrawer`
- `EmptyState`
- `ErrorState`
- `ConfirmDialog`

Les composants métier ne doivent pas devenir des composants UI génériques trop complexes.

---

## 7. Principes UX

- Une tâche principale clairement visible par écran.
- Pas plus d’informations que nécessaire dans les listes.
- Détail complet accessible sans perdre le contexte.
- Les statuts ont un libellé humain et une couleur cohérente.
- Les décisions sensibles demandent confirmation et récapitulatif.
- Les erreurs indiquent quoi corriger.
- Les formulaires longs sont divisés en sections, pas en multiples écrans inutiles.
- Les filtres courants sont rapides ; les filtres avancés sont repliables.
- Les dates et numéros administratifs sont affichés dans un format stable.
- L’historique est lisible comme une chronologie, pas comme un log technique.

---

## 8. Accessibilité

- Focus visible.
- Navigation clavier.
- Labels associés aux champs.
- Icônes accompagnées d’un texte ou d’un libellé accessible.
- Ne jamais transmettre une information uniquement par la couleur.
- Zones cliquables suffisamment grandes.
- Contrastes vérifiés.
- Messages d’erreur annoncés et associés au champ.

---

## 9. États obligatoires de chaque écran

- chargement ;
- données disponibles ;
- résultat vide ;
- aucun résultat après filtre ;
- accès refusé ;
- erreur récupérable ;
- erreur bloquante ;
- succès d’action ;
- mode lecture seule ;
- mode hors connexion ou connexion dégradée si cette fonction est retenue.
