-- La Directrice conserve ses fonctions métier, mais n'administre plus
-- les utilisateurs, les rôles ni la configuration de l'application.
update public.roles
set description = 'Direction métier'
where id = 'role-directrice';

delete from public.role_permissions
where role_id = 'role-directrice'
  and permission_code in (
    'utilisateur.lire',
    'utilisateur.creer',
    'utilisateur.modifier',
    'utilisateur.desactiver',
    'utilisateur.reinitialiser_mdp',
    'role.lire',
    'role.gerer',
    'permission.attribuer',
    'unite.lire',
    'unite.gerer',
    'parametre.gerer',
    'type_courrier.gerer',
    'workflow.gerer'
  );

-- Retire aussi d'éventuels droits directs accordés aux comptes Directrice.
delete from public.user_permissions as permission
using public.user_roles as user_role
where permission.user_id = user_role.user_id
  and user_role.role_id = 'role-directrice'
  and permission.permission_code in (
    'utilisateur.lire',
    'utilisateur.creer',
    'utilisateur.modifier',
    'utilisateur.desactiver',
    'utilisateur.reinitialiser_mdp',
    'role.lire',
    'role.gerer',
    'permission.attribuer',
    'unite.lire',
    'unite.gerer',
    'parametre.gerer',
    'type_courrier.gerer',
    'workflow.gerer'
  );
