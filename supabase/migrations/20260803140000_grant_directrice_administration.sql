-- La Directrice dispose des mêmes accès d'administration que la DFM adjointe.
update public.roles
set description = 'Direction métier et administration'
where id = 'role-directrice';

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-directrice', code, 'ORGANIZATION'::public.scope_type
from public.permissions
where code in (
  'utilisateur.lire','utilisateur.creer','utilisateur.modifier','utilisateur.desactiver',
  'utilisateur.reinitialiser_mdp','role.lire','role.gerer','permission.attribuer','unite.lire',
  'unite.gerer','parametre.gerer','type_courrier.gerer','workflow.gerer'
)
on conflict do nothing;
