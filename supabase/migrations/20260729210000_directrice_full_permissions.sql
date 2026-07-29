-- Directrice : toutes les permissions (équivalent Super Admin côté métier),
-- sauf gestion des comptes SUPER_ADMIN (règles applicatives + filtre liste).

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-directrice', p.code, 'ORGANIZATION'::public.scope_type
from public.permissions p
on conflict do nothing;
