-- ADMIN_SECURITE est un rôle strictement administratif : configuration,
-- utilisateurs, rôles et habilitations. Aucun accès au métier courrier/pilotage.

delete from public.role_permissions
where role_id = 'role-admin-securite';

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-admin-securite', p.code, 'ORGANIZATION'::public.scope_type
from public.permissions p
where p.code in (
  'utilisateur.lire', 'utilisateur.creer', 'utilisateur.modifier',
  'utilisateur.desactiver', 'utilisateur.reinitialiser_mdp',
  'role.lire', 'role.gerer', 'permission.attribuer',
  'unite.lire', 'unite.gerer', 'parametre.gerer', 'type_courrier.gerer',
  'workflow.lire', 'workflow.creer', 'workflow.publier',
  'workflow.archiver', 'workflow.gerer'
)
on conflict do nothing;

-- Nettoie les éventuels droits directs historiques devenus incompatibles.
delete from public.user_permissions up
using public.user_roles ur, public.roles r
where up.user_id = ur.user_id
  and ur.role_id = r.id
  and r.code = 'ADMIN_SECURITE'
  and up.permission_code not in (
    'utilisateur.lire', 'utilisateur.creer', 'utilisateur.modifier',
    'utilisateur.desactiver', 'utilisateur.reinitialiser_mdp',
    'role.lire', 'role.gerer', 'permission.attribuer',
    'unite.lire', 'unite.gerer', 'parametre.gerer', 'type_courrier.gerer',
    'workflow.lire', 'workflow.creer', 'workflow.publier',
    'workflow.archiver', 'workflow.gerer'
  );

create or replace function public.has_permission(p_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_direct public.permission_effect;
  v_role_ok boolean;
  v_is_security_admin boolean;
begin
  if v_uid is null then return false; end if;
  if not exists (select 1 from public.profiles pr where pr.id = v_uid and pr.active) then
    return false;
  end if;

  if exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = v_uid and r.code = 'SUPER_ADMIN' and r.active
  ) then return true; end if;

  select exists (
    select 1 from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = v_uid and r.code = 'ADMIN_SECURITE' and r.active
      and (ur.valid_from is null or ur.valid_from <= now())
      and (ur.valid_to is null or ur.valid_to >= now())
  ) into v_is_security_admin;

  if v_is_security_admin and p_permission not in (
    'utilisateur.lire', 'utilisateur.creer', 'utilisateur.modifier',
    'utilisateur.desactiver', 'utilisateur.reinitialiser_mdp',
    'role.lire', 'role.gerer', 'permission.attribuer',
    'unite.lire', 'unite.gerer', 'parametre.gerer', 'type_courrier.gerer',
    'workflow.lire', 'workflow.creer', 'workflow.publier',
    'workflow.archiver', 'workflow.gerer'
  ) then return false; end if;

  select up.effect into v_direct
  from public.user_permissions up
  where up.user_id = v_uid and up.permission_code = p_permission
    and (up.valid_from is null or up.valid_from <= now())
    and (up.valid_to is null or up.valid_to >= now())
  order by case when up.effect = 'DENY' then 0 else 1 end
  limit 1;

  if v_direct = 'DENY' then return false; end if;
  if v_direct = 'ALLOW' then return true; end if;

  select exists (
    select 1 from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    where ur.user_id = v_uid and rp.permission_code = p_permission
      and (ur.valid_from is null or ur.valid_from <= now())
      and (ur.valid_to is null or ur.valid_to >= now())
  ) into v_role_ok;
  return coalesce(v_role_ok, false);
end;
$$;
