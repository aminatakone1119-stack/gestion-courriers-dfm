-- Seed référentiels (sans comptes auth — les profils seront liés après création Auth).

insert into public.organizational_units (id, code, name, type, parent_id, active, display_order) values
  ('DFM', 'DFM', 'Direction des Finances et du Matériel (DFM)', 'DIRECTION', null, true, 1),
  ('SECRETARIAT_COURRIER', 'SEC_COURRIER', 'Secrétariat Général / Service Courrier', 'SECRETARIAT', 'DFM', true, 3),
  ('SECRETARIAT_PARTICULIER', 'SEC_PARTICULIER', 'Secrétariat Particulier', 'SECRETARIAT', 'DFM', true, 4),
  ('DIV_FINANCES', 'DIV_FIN', 'Division des Finances', 'DIVISION', 'DFM', true, 10),
  ('SEC_ETUDE_BUDGET', 'SEC_ETU_BUD', 'Section Étude et Préparation du Budget', 'SECTION', 'DIV_FINANCES', true, 11),
  ('SEC_EXEC_BUDGET', 'SEC_EXE_BUD', 'Section Exécution du Budget', 'SECTION', 'DIV_FINANCES', true, 12),
  ('DIV_APPRO', 'DIV_APP', 'Division Approvisionnement et Marchés Publics', 'DIVISION', 'DFM', true, 20),
  ('SEC_APPRO', 'SEC_APP', 'Section Approvisionnement et Marchés Publics', 'SECTION', 'DIV_APPRO', true, 21),
  ('SEC_MARCHES_BAUX', 'SEC_MAR_BAUX', 'Section Marchés, Conventions et Baux', 'SECTION', 'DIV_APPRO', true, 22),
  ('DIV_COMPTA_MATIERES', 'DIV_MAT', 'Division Comptabilité-Matières', 'DIVISION', 'DFM', true, 30),
  ('SEC_MOUVEMENT_CERTIF', 'SEC_MOUV_CERT', 'Section Tenue des Documents de Mouvement et Certification', 'SECTION', 'DIV_COMPTA_MATIERES', true, 31),
  ('SEC_COMPTA_MATERIELS', 'SEC_MAT_SERV', 'Section Tenue de la Comptabilité des Matériels en service', 'SECTION', 'DIV_COMPTA_MATIERES', true, 32),
  ('CHARGE_FICHES_CASIERS', 'CHAR_CASIERS', 'Chargé des Fiches Casiers', 'SECTION', 'DIV_COMPTA_MATIERES', true, 33),
  ('CDI', 'CDI', 'Centre de Documentation et d''Informatique', 'CENTRE', 'DFM', true, 40),
  ('REGIE_AVANCES', 'REG_AVANCE', 'Régie d''Avances', 'REGIE', 'DFM', true, 50),
  ('REGIE_SPECIALE', 'REG_SPEC', 'Régie Spéciale', 'REGIE', 'DFM', true, 51)
on conflict (id) do update set
  name = excluded.name,
  code = excluded.code,
  type = excluded.type,
  parent_id = excluded.parent_id,
  active = excluded.active,
  display_order = excluded.display_order;

insert into public.roles (id, code, label, description) values
  ('role-super-admin', 'SUPER_ADMIN', 'Super Administrateur', 'Accès total — création hors UI, max 2'),
  ('role-admin-securite', 'ADMIN_SECURITE', 'Administrateur', 'Gestion des comptes (hors Super Admin)'),
  ('role-directrice', 'DIRECTRICE', 'Directrice de la DFM', 'Direction métier'),
  ('role-dfm-adjointe', 'DFM_ADJOINTE', 'DFM Adjointe', 'Examen et décision par délégation'),
  ('role-secretaire', 'SECRETAIRE_COURRIER', 'Secrétaire / Service Courrier', 'Enregistrement et transmission'),
  ('role-chef-unite', 'CHEF_UNITE', 'Chef de Division / Section', 'Traitement des affectations'),
  ('role-agent-traitement', 'AGENT_TRAITEMENT', 'Agent de traitement', 'Traitement des affectations au sein de l’unité')
on conflict (id) do update set label = excluded.label, description = excluded.description;

insert into public.permissions (code, domain, action, description) values
  ('utilisateur.lire', 'utilisateur', 'lire', 'Consulter les utilisateurs'),
  ('utilisateur.creer', 'utilisateur', 'creer', 'Créer un utilisateur'),
  ('utilisateur.modifier', 'utilisateur', 'modifier', 'Modifier un utilisateur'),
  ('utilisateur.desactiver', 'utilisateur', 'desactiver', 'Désactiver un utilisateur'),
  ('utilisateur.reinitialiser_mdp', 'utilisateur', 'reinitialiser_mdp', 'Réinitialiser le mot de passe d’un autre utilisateur'),
  ('role.lire', 'role', 'lire', 'Consulter les rôles'),
  ('role.gerer', 'role', 'gerer', 'Gérer les rôles'),
  ('permission.attribuer', 'permission', 'attribuer', 'Attribuer permissions directes'),
  ('unite.lire', 'unite', 'lire', 'Consulter les unités'),
  ('unite.gerer', 'unite', 'gerer', 'Gérer les unités'),
  ('parametre.gerer', 'parametre', 'gerer', 'Gérer les paramètres'),
  ('courrier.entrant.lire', 'courrier', 'entrant.lire', 'Lire courriers entrants'),
  ('courrier.entrant.creer', 'courrier', 'entrant.creer', 'Créer courrier entrant'),
  ('courrier.entrant.modifier_brouillon', 'courrier', 'entrant.modifier_brouillon', 'Modifier brouillon entrant'),
  ('courrier.entrant.enregistrer', 'courrier', 'entrant.enregistrer', 'Enregistrer définitivement'),
  ('courrier.entrant.transmettre_examen', 'courrier', 'entrant.transmettre_examen', 'Soumettre à la Direction'),
  ('courrier.examiner', 'courrier', 'examiner', 'Examiner un courrier'),
  ('courrier.decider', 'courrier', 'decider', 'Décider sur un courrier'),
  ('courrier.imputer', 'courrier', 'imputer', 'Imputer un courrier'),
  ('courrier.retourner_correction', 'courrier', 'retourner_correction', 'Retour pour correction'),
  ('courrier.definir_echeance', 'courrier', 'definir_echeance', 'Définir une échéance'),
  ('courrier.classer_directement', 'courrier', 'classer_directement', 'Classer directement'),
  ('courrier.reouvrir', 'courrier', 'reouvrir', 'Rouvrir un dossier'),
  ('courrier.sortant.lire', 'courrier', 'sortant.lire', 'Lire courriers sortants'),
  ('courrier.sortant.creer', 'courrier', 'sortant.creer', 'Créer courrier sortant'),
  ('courrier.sortant.enregistrer', 'courrier', 'sortant.enregistrer', 'Enregistrer sortant'),
  ('courrier.sortant.expedier', 'courrier', 'sortant.expedier', 'Expédier un sortant'),
  ('affectation.creer', 'affectation', 'creer', 'Créer une affectation'),
  ('affectation.accuser_reception', 'affectation', 'accuser_reception', 'Accuser réception'),
  ('affectation.prendre_en_charge', 'affectation', 'prendre_en_charge', 'Prendre en charge'),
  ('affectation.signaler_erreur', 'affectation', 'signaler_erreur', 'Signaler erreur d''affectation'),
  ('traitement.mettre_a_jour', 'traitement', 'mettre_a_jour', 'Mettre à jour le traitement'),
  ('traitement.ajouter_document', 'traitement', 'ajouter_document', 'Ajouter une pièce'),
  ('traitement.terminer', 'traitement', 'terminer', 'Terminer une tâche'),
  ('signature.gerer_propre', 'signature', 'gerer_propre', 'Gérer sa signature'),
  ('signature.appliquer', 'signature', 'appliquer', 'Appliquer une signature'),
  ('type_courrier.gerer', 'type_courrier', 'gerer', 'Gérer les types'),
  ('workflow.gerer', 'workflow', 'gerer', 'Gérer les workflows'),
  ('dashboard.personnel.lire', 'dashboard', 'personnel.lire', 'Dashboard personnel'),
  ('dashboard.unite.lire', 'dashboard', 'unite.lire', 'Dashboard unité'),
  ('dashboard.organisation.lire', 'dashboard', 'organisation.lire', 'Dashboard organisation'),
  ('audit.lire', 'audit', 'lire', 'Lire le journal d''audit'),
  ('document.imprimer', 'document', 'imprimer', 'Imprimer un document administratif'),
  ('document.personnaliser', 'document', 'personnaliser', 'Personnaliser le document d''un courrier'),
  ('document.modele.lire', 'document', 'modele.lire', 'Consulter les modèles d''impression'),
  ('document.modele.gerer', 'document', 'modele.gerer', 'Gérer les modèles d''impression'),
  ('document.modele.restaurer', 'document', 'modele.restaurer', 'Restaurer un modèle d''impression')
on conflict (code) do update set description = excluded.description;

-- Rattachements rôle → permissions
delete from public.role_permissions where role_id = 'role-directrice';
insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-directrice', code, 'ORGANIZATION'::public.scope_type
from public.permissions
where code in (
  'courrier.entrant.lire','courrier.examiner','courrier.decider','courrier.imputer','courrier.retourner_correction',
  'courrier.definir_echeance','courrier.classer_directement','courrier.reouvrir',
  'signature.gerer_propre','signature.appliquer','dashboard.organisation.lire','audit.lire',
  'document.imprimer','document.personnaliser','document.modele.lire'
)
on conflict do nothing;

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

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-secretaire', code, 'ORGANIZATION'::public.scope_type
from public.permissions
where code in (
  'courrier.entrant.lire','courrier.entrant.creer','courrier.entrant.modifier_brouillon',
  'courrier.entrant.enregistrer','courrier.entrant.transmettre_examen',
  'courrier.sortant.lire','courrier.sortant.creer','courrier.sortant.enregistrer','courrier.sortant.expedier',
  'affectation.creer','dashboard.personnel.lire','dashboard.unite.lire',
  'document.imprimer','document.personnaliser','document.modele.lire'
)
on conflict do nothing;

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-chef-unite', code, 'UNIT'::public.scope_type
from public.permissions
where code in (
  'courrier.entrant.lire','affectation.accuser_reception','affectation.prendre_en_charge',
  'affectation.signaler_erreur','traitement.mettre_a_jour','traitement.ajouter_document',
  'traitement.terminer','dashboard.unite.lire'
)
on conflict do nothing;

delete from public.role_permissions where role_id = 'role-admin-securite';
insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-admin-securite', code, 'ORGANIZATION'::public.scope_type
from public.permissions
where code in (
  'utilisateur.lire','utilisateur.creer','utilisateur.modifier','utilisateur.desactiver',
  'utilisateur.reinitialiser_mdp','role.lire','role.gerer','permission.attribuer','unite.lire',
  'unite.gerer','parametre.gerer','type_courrier.gerer','workflow.gerer',
  'document.modele.lire','document.modele.gerer','document.modele.restaurer'
)
on conflict do nothing;

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-agent-traitement', code, 'UNIT'::public.scope_type
from public.permissions
where code in (
  'courrier.entrant.lire','affectation.accuser_reception','affectation.prendre_en_charge',
  'affectation.signaler_erreur','traitement.mettre_a_jour','traitement.ajouter_document',
  'traitement.terminer','dashboard.unite.lire'
)
on conflict do nothing;

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-super-admin', code, 'ORGANIZATION'::public.scope_type
from public.permissions
on conflict do nothing;

insert into public.instruction_definitions (code, label, category) values
  ('MEN_PARLER', 'M''en parler', 'REMINDER'),
  ('POUR_ELEMENT_REPONSE', 'Pour élément de réponse', 'TASK'),
  ('DISPOSITION_A_PRENDRE', 'Disposition à prendre', 'TASK'),
  ('A_DIFFUSER', 'À diffuser', 'TASK'),
  ('POUR_ATTRIBUTION', 'Pour attribution', 'TASK'),
  ('A_REMETTRE_A_L_INTERESSE', 'À remettre à l''intéressé(e)', 'TASK'),
  ('URGENT', 'Urgent', 'PRIORITE'),
  ('POUR_INFORMATION', 'Pour information', 'INFORMATION'),
  ('POUR_EXPLOITATION', 'Pour exploitation', 'TASK'),
  ('A_SUIVRE', 'À suivre', 'TASK'),
  ('POUR_RENDRE_COMPTE', 'Pour rendre compte', 'REMINDER'),
  ('ME_RAPPELER', 'Me rappeler', 'REMINDER'),
  ('A_CLASSER', 'À classer', 'CLOSURE'),
  ('A_CORRIGER', 'À corriger', 'TASK'),
  ('ETUDE', 'Étude', 'TASK'),
  ('SYNTHESE', 'Synthèse', 'TASK')
on conflict (code) do update set label = excluded.label, category = excluded.category;

insert into public.courier_types (id, code, name, default_priority, required_documents, default_workflow_name, default_instructions, default_units, active) values
  ('dt-stage', 'STAGE', 'Demande de stage', 'URGENTE', '["Lettre de demande","CV","Relevé de notes"]'::jsonb, 'Circuit Standard Demande de Stage', array['DISPOSITION_A_PRENDRE','POUR_ATTRIBUTION'], array['DIV_FINANCES','SECRETARIAT_COURRIER'], true),
  ('dt-facture', 'FACTURE', 'Facture / Décompte', 'NORMALE', '["Facture","Bordereau"]'::jsonb, 'Circuit Validation & Liquidation Financière', array['POUR_ATTRIBUTION','DISPOSITION_A_PRENDRE'], array['DIV_APPRO','CDI'], true),
  ('dt-note', 'NOTE_SERVICE', 'Note de service', 'NORMALE', '["Projet de Note"]'::jsonb, 'Circuit Diffusion Interne DFM', array['A_DIFFUSER','POUR_INFORMATION'], array['DIV_FINANCES','DIV_APPRO'], true),
  ('dt-general', 'COURRIER_GEN', 'Courrier général', 'NORMALE', '["Document scanné original"]'::jsonb, 'Circuit Général d''Examen Directrice', array['POUR_EXPLOITATION'], array['DIV_FINANCES'], true),
  ('dt-contrat', 'CONTRAT', 'Contrat / Convention', 'URGENTE', '["Projet de contrat"]'::jsonb, 'Circuit Validation Marchés & Conventions', array['ETUDE','SYNTHESE'], array['DIV_APPRO','DIV_FINANCES'], true)
on conflict (id) do update set name = excluded.name, active = excluded.active;

insert into public.numbering_sequences (sequence_key, year, suffix, next_number, pad_length)
values
  ('ENTRANT', extract(year from now())::integer, 'DFM-MTFPDS', 1, 4),
  ('SORTANT', extract(year from now())::integer, 'DFM-MTFPDS', 1, 4)
on conflict (sequence_key, year) do nothing;
