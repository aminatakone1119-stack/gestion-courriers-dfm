# Diagramme de classes

Cette vue présente les principales entités métier et de persistance utilisées par l’application, sans les composants techniques de l’interface.

```mermaid
classDiagram
    class Profil {
        UUID id
        String email
        String nomComplet
        String telephone
        Boolean actif
        Boolean signatureActive
    }
    class Role {
        String id
        String code
        String libelle
        Boolean actif
    }
    class Permission {
        String code
        String domaine
        String action
        String description
    }
    class UniteOrganisationnelle {
        String id
        String code
        String nom
        String type
        Boolean active
    }
    class Courrier {
        UUID id
        String direction
        String numeroInterne
        String objet
        String typeCourrier
        String priorite
        String confidentialite
        String statut
        Date echeance
    }
    class DocumentCourrier {
        UUID id
        String titre
        String categorie
        String cheminStockage
        Integer version
        DateTime dateSignature
    }
    class Decision {
        UUID id
        String typeDecision
        String priorite
        Date echeance
        String observation
        String motifRejet
    }
    class Consigne {
        String code
        String libelle
        String categorie
    }
    class Affectation {
        UUID id
        Boolean destinatairePrincipal
        String statut
        DateTime dateAffectation
        DateTime datePriseEnCharge
        DateTime dateFin
    }
    class ActionConsigne {
        UUID id
        String statut
        Boolean rapportRequis
        String resultat
    }
    class Workflow {
        UUID id
        String code
        String nom
        Integer version
        String statut
        String direction
    }
    class EtapeWorkflow {
        UUID id
        String code
        String libelle
        String typeEtape
        Boolean initiale
        Boolean terminale
    }
    class InstanceWorkflow {
        UUID id
        Integer versionModele
        String etat
        DateTime demarrage
        DateTime fin
    }
    class Notification {
        UUID id
        String titre
        String message
        DateTime lueLe
    }
    class JournalAudit {
        UUID id
        String action
        String typeRessource
        String identifiantRessource
        String details
        DateTime dateCreation
    }

    Profil "0..*" -- "1" UniteOrganisationnelle : appartient à
    Profil "0..*" -- "0..*" Role : possède
    Role "0..*" -- "0..*" Permission : accorde
    Profil "1" -- "0..*" Notification : reçoit
    Profil "1" -- "0..*" JournalAudit : produit
    Profil "1" -- "0..*" Courrier : enregistre
    UniteOrganisationnelle "1" -- "0..*" Courrier : origine
    Courrier "1" *-- "0..*" DocumentCourrier : contient
    Courrier "1" *-- "0..*" Decision : reçoit
    Decision "0..*" -- "0..*" Consigne : prescrit
    Courrier "1" *-- "0..*" Affectation : génère
    Decision "0..1" -- "0..*" Affectation : déclenche
    UniteOrganisationnelle "1" -- "0..*" Affectation : destinataire
    Affectation "1" *-- "0..*" ActionConsigne : détaille
    Workflow "1" *-- "1..*" EtapeWorkflow : définit
    Workflow "1" -- "0..*" InstanceWorkflow : instancie
    Courrier "1" -- "0..1" InstanceWorkflow : suit
    InstanceWorkflow "0..*" -- "1" EtapeWorkflow : étape courante
```
