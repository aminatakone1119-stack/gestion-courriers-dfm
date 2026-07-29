# Checklist recette Phase 9 (MVP)

Exécuter manuellement après `yarn test` et déploiement preview.

## Smoke technique
- [ ] `yarn tsc --noEmit` OK
- [ ] `yarn test` OK
- [ ] `yarn build` OK
- [ ] Login Super Admin / Secrétaire / Directrice

## Parcours métier
- [ ] Enregistrer entrant + PDF → N° atomique
- [ ] Transmettre → visible À examiner
- [ ] Décision imputer → affectations créées
- [ ] Accuser / terminer côté unité
- [ ] Créer sortant lié → expédier
- [ ] Recherche multicritère + export CSV
- [ ] Échéances (créer un courrier avec deadline passée)
- [ ] Archiver un dossier terminé
- [ ] Notification inbox après action
- [ ] Configuration : lire workflow publié ; dupliquer version

## Sécurité
- [ ] Secrétaire ne peut pas décider (UI + Server Action)
- [ ] RLS : utilisateur A ne voit pas les notifs de B
- [ ] Pas de secrets dans le repo / UI

## Accessibilité / UX (échantillon)
- [ ] Navigation clavier login + formulaire entrant
- [ ] Contrastes badges statut lisibles
- [ ] Messages d’erreur métier explicites
