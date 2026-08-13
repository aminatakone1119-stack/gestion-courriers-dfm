-- Replace the legacy deputy role while preserving existing user assignments.
insert into public.roles (id, code, label, description)
values ('role-dfm-adjointe', 'DFM_ADJOINTE', 'DFM Adjointe', 'Examen et décision par délégation')
on conflict (id) do update set
  code = excluded.code,
  label = excluded.label,
  description = excluded.description;

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-dfm-adjointe', code, 'ORGANIZATION'::public.scope_type
from public.permissions
where code in (
  'courrier.entrant.lire','courrier.examiner','courrier.decider','courrier.imputer','courrier.retourner_correction',
  'courrier.definir_echeance','courrier.classer_directement','courrier.reouvrir',
  'signature.gerer_propre','signature.appliquer','dashboard.organisation.lire','audit.lire',
  'utilisateur.lire','utilisateur.creer','utilisateur.modifier','utilisateur.desactiver',
  'utilisateur.reinitialiser_mdp','role.lire','role.gerer','permission.attribuer','unite.lire',
  'unite.gerer','parametre.gerer','type_courrier.gerer','workflow.gerer'
)
on conflict do nothing;

update public.user_roles
set role_id = 'role-dfm-adjointe'
where role_id = 'role-dfm-adjoint';

delete from public.roles where id = 'role-dfm-adjoint';
