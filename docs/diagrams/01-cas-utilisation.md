# Diagramme de cas d’utilisation

Ce diagramme synthétise les fonctions accessibles aux quatre acteurs principaux. Les unités de traitement regroupent la DAMP, la DCM, la DF, le CDI et les régies.

```mermaid
flowchart LR
    admin["Administrateur"]
    secretaire["Secrétaire"]

    subgraph systeme["Système DFM-MTFPDS"]
        direction TB
        auth(["S’authentifier"])

        subgraph administration["Administration"]
            users(["Gérer les utilisateurs"])
            roles(["Gérer rôles et permissions"])
        end

        subgraph courrier["Gestion et suivi des courriers"]
            enregistrer(["Enregistrer un courrier"])
            consulter(["Consulter les courriers"])
            rechercher(["Rechercher un courrier"])
            transmettre(["Transmettre un courrier"])
            suivre(["Suivre le traitement"])
            historique(["Consulter l’historique"])
            archiver(["Archiver un courrier terminé"])
        end

        subgraph direction["Décision de la Direction"]
            examiner(["Examiner un courrier"])
            imputer(["Orienter et imputer"])
            consigne(["Enregistrer une consigne"])
            signer(["Signer un courrier"])
        end

        subgraph traitement["Traitement par les unités"]
            prendre(["Prendre en charge"])
            traiter(["Traiter un courrier"])
        end
    end

    directrice["Directrice"]
    unite["Unité de traitement<br/>DAMP · DCM · DF · CDI · Régies"]

    admin --- auth
    admin --- users
    admin --- roles

    secretaire --- auth
    secretaire --- enregistrer
    secretaire --- consulter
    secretaire --- rechercher
    secretaire --- transmettre
    secretaire --- suivre
    secretaire --- historique
    secretaire --- archiver

    auth --- directrice
    consulter --- directrice
    rechercher --- directrice
    examiner --- directrice
    imputer --- directrice
    consigne --- directrice
    suivre --- directrice
    historique --- directrice
    signer --- directrice
    archiver --- directrice

    auth --- unite
    consulter --- unite
    prendre --- unite
    traiter --- unite
    suivre --- unite
    historique --- unite

    transmettre -.-> examiner
    examiner -.-> imputer
    imputer -.-> consigne
    consigne -.-> prendre
```
