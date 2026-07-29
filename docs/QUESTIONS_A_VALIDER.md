# QUESTIONS_A_VALIDER.md

## Mode d’emploi

- **P0** : bloque la conception correcte ou la sécurité.
- **P1** : nécessaire avant le module concerné.
- **P2** : peut être décidé pendant le développement.

Les réponses validées doivent être intégrées dans le cahier des charges, puis retirées ou marquées comme résolues ici.

---

## A. Organisation et acteurs

1. **P0** Quelle est la liste officielle et actuelle des directions, divisions, sections, régies et secrétariats devant apparaître dans l’application ?
2. **P0** Quel est précisément le rôle du DFM/Adjoint dans l’examen : avant la Directrice, après elle, à sa place ou seulement pour certains courriers ?
3. **P0** Qui peut administrer les utilisateurs, rôles, permissions et unités ?
4. **P1** Un utilisateur peut‑il appartenir à plusieurs unités ou assurer plusieurs fonctions ?
5. **P1** Existe‑t‑il plusieurs secrétaires ou agents du Service courrier travaillant en parallèle ?
6. **P1** Les responsables de section doivent‑ils être utilisateurs dès le MVP ?
7. **P2** Faut‑il prévoir un profil auditeur ou consultation seule ?

---

## B. Réception et numérotation

8. **P0** Quel est le format exact du numéro interne ? Exemple attendu : `2026/000123/DFM‑MTFPDS` ou autre.
9. **P0** La séquence recommence‑t‑elle chaque année ?
10. **P0** Les courriers entrants et sortants utilisent‑ils des séquences différentes ?
11. **P1** Quels champs sont obligatoires lorsque le courrier n’a pas de numéro externe ou de date lisible ?
12. **P1** Le scan du courrier original est‑il obligatoire avant soumission à la Directrice ?
13. **P1** Quels canaux de réception existent : dépôt physique, email, coursier, autre service, plateforme ?
14. **P1** Comment gère‑t‑on un courrier confidentiel ou réservé ?
15. **P2** Faut‑il enregistrer l’emplacement physique du document après numérisation ?
16. **P2** Faut‑il importer l’historique Excel et, si oui, quelle période et quelle qualité de données ?

---

## C. Types et circuits

17. **P0** Quelle est la liste initiale des types de courrier ?
18. **P0** Quels types ont déjà un traitement connu et répétitif ?
19. **P0** Pour quels types la Directrice doit‑elle obligatoirement intervenir ?
20. **P0** Existe‑t‑il des courriers pouvant être automatiquement orientés sans examen de la Directrice ? Sous quelles conditions ?
21. **P1** Qui peut créer, modifier et publier un workflow ?
22. **P1** Le type peut‑il être corrigé après enregistrement ou après examen ?
23. **P1** Un même courrier peut‑il être envoyé simultanément à plusieurs unités ?
24. **P1** Faut‑il distinguer destinataire principal, copies pour information et contributeurs ?
25. **P1** Les actions peuvent‑elles être séquentielles ou uniquement parallèles ?
26. **P1** Quelle différence métier exacte existe entre « Pour attribution », « Pour exploitation », « Étude » et « Disposition à prendre » ?
27. **P2** Un workflow en cours peut‑il être migré vers une nouvelle version ? Qui décide ?

---

## D. États, délais et clôture

28. **P0** Quelle liste de statuts doit être visible aux utilisateurs ?
29. **P0** À quel moment un courrier est‑il considéré comme terminé ?
30. **P1** Le délai commence‑t‑il à la réception, à l’enregistrement, à l’affectation ou à l’accusé de réception ?
31. **P1** Quels délais standards existent selon le type ou la consigne ?
32. **P1** Qui peut prolonger une échéance et avec quel motif ?
33. **P1** Quelles preuves sont obligatoires pour terminer un traitement ?
34. **P1** Qui peut rouvrir un dossier terminé ou archivé ?
35. **P2** Comment traiter un courrier perdu physiquement mais présent numériquement ?

---

## E. Directrice, décision et signature

36. **P0** La signature attendue est‑elle un visa interne ou doit‑elle avoir une valeur juridique de signature électronique certifiée ?
37. **P0** La Directrice peut‑elle déléguer l’examen et/ou la signature au DFM/Adjoint ?
38. **P0** Qui valide l’activation de la signature d’un utilisateur ?
39. **P1** Quels formats sont acceptés : dessin, image PNG, signature scannée, certificat ?
40. **P1** La signature doit‑elle être placée à une position choisie ou dans une zone prédéfinie du modèle ?
41. **P1** Faut‑il gérer plusieurs signatures ou paraphe par utilisateur ?
42. **P1** Une nouvelle authentification ou un code PIN est‑il requis avant chaque signature ?
43. **P1** Quels documents peuvent être signés dans le MVP ?
44. **P2** Faut‑il afficher un QR code ou une empreinte de vérification sur le document signé ?

---

## F. Demande de stage

45. **P0** Quels champs exacts doivent être enregistrés pour une demande de stage ?
46. **P0** Qui décide de la durée et de l’unité d’accueil : Directrice seule ou proposition du Secrétariat ?
47. **P1** Le programme de stage suit‑il un modèle officiel fourni ?
48. **P1** Après transmission à l’unité, le suivi du déroulement du stage appartient‑il à cette application ou le dossier est‑il clôturé ?
49. **P1** Comment notifier le demandeur de l’approbation ou du rejet ?

---

## G. Courriers sortants

50. **P0** Quelles informations sont enregistrées dans le registre des sortants ?
51. **P0** Qui peut créer, valider, signer, numéroter et expédier un courrier sortant ?
52. **P1** Un sortant peut‑il être autonome ou doit‑il toujours être lié à un entrant ?
53. **P1** Quels modes d’expédition et preuves doivent être gérés ?
54. **P1** Une réponse peut‑elle répondre à plusieurs courriers entrants ?
55. **P2** Faut‑il gérer des modèles Word/PDF modifiables dans l’application ?

---

## H. Notifications, tableaux de bord et rapports

56. **P0** Le MVP utilise‑t‑il uniquement des notifications internes, ou aussi email/SMS/WhatsApp ?
57. **P1** Quelles alertes sont obligatoires ?
58. **P1** Quels indicateurs attendent la Directrice et le Secrétariat ?
59. **P1** Quels rapports doivent être exportables et dans quels formats ?
60. **P2** Faut‑il envoyer un résumé quotidien ou hebdomadaire ?

---

## I. Sécurité, données et exploitation

61. **P0** Où l’application sera‑t‑elle hébergée et quelles contraintes de localisation des données existent ?
62. **P0** Quelles sont les durées de conservation des courriers, documents, signatures et audits ?
63. **P0** Quel niveau de confidentialité existe : public interne, restreint, confidentiel, secret ?
64. **P1** Combien d’utilisateurs et quel volume annuel de courriers sont prévus ?
65. **P1** Quelle est la qualité de la connexion dans les bureaux ? Un mode dégradé est‑il nécessaire ?
66. **P1** Quels appareils et navigateurs seront utilisés ?
67. **P1** Qui est responsable des sauvegardes et de la restauration ?
68. **P1** Faut‑il une MFA pour les comptes sensibles ?
69. **P2** Existe‑t‑il une politique institutionnelle de sécurité ou d’archivage à respecter ?

---

## J. Interface et déploiement

70. **P0** Existe‑t‑il un logo et une charte institutionnelle à intégrer en plus de la palette fournie ?
71. **P1** L’application sera‑t‑elle uniquement en français ?
72. **P1** Le mobile est‑il un usage principal ou secondaire ?
73. **P1** Qui participera à la recette fonctionnelle ?
74. **P1** Quelle date cible et quelle équipe de développement ?
75. **P1** Faut‑il prévoir des environnements recette et production distincts dès le départ ?
76. **P2** Quel nom de domaine et quelle méthode de connexion seront utilisés ?
