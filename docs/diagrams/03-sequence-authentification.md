# Diagramme de séquence — Authentification

Cette version présente le processus d’authentification selon trois couches : l’utilisateur, le système DFM-MTFPDS et les services Supabase.

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant S as Système DFM-MTFPDS
    participant DB as Supabase Auth et Base de données

    U->>S: Saisir l’adresse e-mail et le mot de passe
    S->>DB: Vérifier les identifiants
    DB-->>S: Résultat de l’authentification

    alt Identifiants valides
        S->>DB: Charger le profil, le rôle et les permissions
        DB-->>S: Profil utilisateur actif
        S-->>U: Afficher le tableau de bord
    else Identifiants incorrects
        S-->>U: Afficher « E-mail ou mot de passe incorrect »
    else Compte inactif
        S->>DB: Fermer la session
        S-->>U: Afficher « Compte non autorisé ou inactif »
    end
```
