# Supabase — DFM Courrier

## Objectif

Brancher le backend réel (Auth, PostgreSQL, Storage, RLS) sans casser le prototype UI (mock localStorage) pendant la refonte Antigravity.

## Fichiers

| Fichier | Rôle |
|---|---|
| `migrations/20260728100000_init_schema.sql` | Tables, enums, `next_internal_number`, `has_permission` |
| `migrations/20260728100001_rls_policies.sql` | RLS + buckets Storage |
| `seed.sql` | Unités, rôles, permissions, consignes, types, séquences |

## Appliquer le schéma

### Option A — SQL Editor (rapide)

1. Ouvrir le projet Supabase → **SQL Editor**
2. Exécuter dans l’ordre les 2 migrations puis `seed.sql`

### Option C — Management API (si `TOKEN` / access token dans `.env.local`)

```bash
yarn db:apply:api
```

Utilise `POST /v1/projects/{ref}/database/query`. Ne jamais committer le token.

## Vérifier

```bash
curl http://localhost:3000/api/health/supabase
```

Attendu : `schemaReady: true`, `unitsCount` > 0.

## Comptes Auth

1. Créer un utilisateur dans **Authentication → Users**
2. Insérer le profil :

```sql
insert into public.profiles (id, email, full_name, unit_id, active)
values ('<auth-user-uuid>', 'email@mtfpds.gov.ml', 'Nom Complet', 'SECRETARIAT_COURRIER', true);

insert into public.user_roles (user_id, role_id)
values ('<auth-user-uuid>', 'role-secretaire');
```

3. Se connecter via `/connexion`

## Basculer le backend données

```env
NEXT_PUBLIC_DFM_DATA_BACKEND=supabase
```

Par défaut : `mock` (RoleSwitcher + localStorage).
