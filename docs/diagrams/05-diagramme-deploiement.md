# Diagramme de déploiement

L’application Next.js est publiée automatiquement sur Netlify depuis la branche principale GitHub. En exécution, le navigateur communique avec Next.js, qui utilise les services Supabase Auth, PostgreSQL et Storage.

```mermaid
flowchart TD
    subgraph cicd["Chaîne de déploiement"]
        direction LR
        dev["Développeur"]
        github[("Dépôt GitHub")]
        netlifyBuild["Build et déploiement Netlify"]
        dev -->|"git push"| github
        github -->|"Déclenchement automatique"| netlifyBuild
    end

    subgraph production["Environnement de production"]
        direction LR
        utilisateur["Utilisateur DFM"]
        navigateur["Navigateur Web"]
        next["Application Next.js sur Netlify"]
        actions["Server Actions et middleware"]
        utilisateur --> navigateur
        navigateur <-->|"HTTPS"| next
        next --> actions
    end

    subgraph supabase["Plateforme Supabase"]
        direction LR
        auth["Supabase Auth"]
        postgres[("PostgreSQL et RLS")]
        storage[("Supabase Storage privé")]
    end

    netlifyBuild -->|"Publie"| next
    actions <-->|"Session SSR"| auth
    actions <-->|"Requêtes métier"| postgres
    actions <-->|"Documents"| storage
    navigateur <-->|"Session et lectures autorisées"| auth
```
