-- L'enregistrement initial des courriers entrants relève du secrétariat courrier.
delete from public.role_permissions
where role_id = 'role-directrice'
  and permission_code = 'courrier.entrant.creer';

delete from public.user_permissions up
using public.user_roles ur
where up.user_id = ur.user_id
  and ur.role_id = 'role-directrice'
  and up.permission_code = 'courrier.entrant.creer';
