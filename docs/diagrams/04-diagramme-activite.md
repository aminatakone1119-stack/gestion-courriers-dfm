# Diagramme d’activité — Gestion d’un courrier

Cette version synthétique présente les principales étapes du traitement d’un courrier, de sa réception à son archivage, son classement ou son rejet.

```mermaid
flowchart TD
    subgraph PROCESSUS["Diagramme d’activité — Gestion d’un courrier"]
        direction TB

        A((Début))
        B["Réception et enregistrement<br/>du courrier"]
        C["Transmission à la Directrice"]
        D["Examen du courrier"]
        E{"Décision"}
        F["Corriger le courrier"]
        G["Affecter le courrier<br/>à une unité"]
        H["Traiter le courrier"]
        I{"Traitement terminé ?"}
        J["Archiver le courrier"]
        K["Rejeter ou classer<br/>le courrier"]
        L(((Fin)))

        A --> B --> C --> D --> E
        E -->|À corriger| F
        F --> C
        E -->|À traiter| G
        G --> H
        H --> I
        I -->|Non| H
        I -->|Oui| J
        E -->|Rejeter ou classer| K
        J --> L
        K --> L
    end

    style PROCESSUS fill:#ffffff,stroke:#000000,stroke-width:4px
    classDef activity fill:#ffffff,stroke:#333333,stroke-width:1.5px,color:#111111
    classDef decision fill:#ffffff,stroke:#333333,stroke-width:1.5px,color:#111111
    classDef terminal fill:#ffffff,stroke:#000000,stroke-width:2px,color:#111111

    class B,C,D,F,G,H,J,K activity
    class E,I decision
    class A,L terminal
```
