-- Admin sécurité + reset MDP + plafond SUPER_ADMIN (max 2)

insert into public.roles (id, code, label, description) values
  (
    'role-admin-securite',
    'ADMIN_SECURITE',
    'Administrateur',
    'Gestion des comptes et habilitations (hors Super Admin)'
  ),
  (
    'role-agent-traitement',
    'AGENT_TRAITEMENT',
    'Agent de traitement',
    'Traitement des affectations au sein de l’unité'
  )
on conflict (id) do update set
  label = excluded.label,
  description = excluded.description,
  code = excluded.code;

insert into public.permissions (code, domain, action, description) values
  (
    'utilisateur.reinitialiser_mdp',
    'utilisateur',
    'reinitialiser_mdp',
    'Réinitialiser le mot de passe d’un autre utilisateur'
  )
on conflict (code) do update set
  domain = excluded.domain,
  action = excluded.action,
  description = excluded.description;

-- Permissions Admin sécurité
insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-admin-securite', code, 'ORGANIZATION'::public.scope_type
from public.permissions
where code in (
  'utilisateur.lire',
  'utilisateur.creer',
  'utilisateur.modifier',
  'utilisateur.desactiver',
  'utilisateur.reinitialiser_mdp',
  'role.lire',
  'permission.attribuer',
  'unite.lire',
  'parametre.gerer',
  'dashboard.organisation.lire',
  'audit.lire'
)
on conflict do nothing;

-- Agent traitement (base)
insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-agent-traitement', code, 'UNIT'::public.scope_type
from public.permissions
where code in (
  'courrier.entrant.lire',
  'affectation.accuser_reception',
  'affectation.prendre_en_charge',
  'affectation.signaler_erreur',
  'traitement.mettre_a_jour',
  'traitement.ajouter_document',
  'traitement.terminer',
  'dashboard.unite.lire'
)
on conflict do nothing;

-- Plafond : maximum 2 Super Administrateurs
create or replace function public.enforce_max_super_admins()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_others int;
begin
  select r.code into v_code
  from public.roles r
  where r.id = new.role_id;

  if v_code is distinct from 'SUPER_ADMIN' then
    return new;
  end if;

  select count(*)::int into v_others
  from public.user_roles ur
  join public.roles r on r.id = ur.role_id
  where r.code = 'SUPER_ADMIN'
    and ur.user_id is distinct from new.user_id;

  if v_others >= 2 then
    raise exception
      'Maximum 2 comptes SUPER_ADMIN. Création uniquement via script dédié (scripts/create-super-admin).';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_max_super_admins on public.user_roles;
create trigger trg_enforce_max_super_admins
  before insert or update on public.user_roles
  for each row
  execute function public.enforce_max_super_admins();
