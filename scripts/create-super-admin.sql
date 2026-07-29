-- À coller dans le SQL Editor Supabase (service / postgres)
-- Crée / met à jour UN Super Admin Auth + profil + rôle (plafond 2 côté trigger).
-- Remplace les valeurs entre <...> avant exécution.
--
-- Prérequis : migration 20260729200000_admin_users_superadmin_cap.sql appliquée
--             et extension pgcrypto / API Auth (préférer le script Node ci-dessous).
--
-- RECOMMANDÉ : utiliser plutôt
--   yarn db:create-super-admin --email=... --password=... --name=...
-- car Auth.users ne se crée pas proprement en SQL pur sans secrets hashés.
--
-- Contrôle quota :
select count(*) as super_admin_count
from public.user_roles ur
join public.roles r on r.id = ur.role_id
where r.code = 'SUPER_ADMIN';
-- Doit rester < 2 avant d’ajouter un nouveau compte via le script Node.
