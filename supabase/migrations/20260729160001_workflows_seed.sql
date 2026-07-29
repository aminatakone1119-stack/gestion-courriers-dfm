-- Seed circuit générique entrant (version 1 publiée) + liaison types

-- Template publié
insert into public.workflow_templates (id, code, name, description, version, status, direction, published_at)
values (
  'a1000000-0000-4000-8000-000000000001',
  'ENTRANT_GENERIQUE',
  'Circuit générique courrier entrant',
  'Enregistrement → Examen → Décision → Affectation → Traitement → Clôture',
  1,
  'PUBLISHED',
  'ENTRANT',
  now()
)
on conflict (code, version) do update set
  name = excluded.name,
  description = excluded.description,
  status = excluded.status,
  published_at = coalesce(public.workflow_templates.published_at, excluded.published_at);

-- Steps (IDs stables)
insert into public.workflow_steps (id, template_id, code, label, step_type, role_hint, sort_order, maps_to_status, is_initial, is_terminal) values
  ('a1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000001', 'ENREGISTREMENT', 'Enregistrement Secrétariat', 'REGISTRATION', 'SECRETAIRE_COURRIER', 10, 'ENREGISTRE', true, false),
  ('a1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000001', 'EXAMEN', 'Examen Directrice', 'REVIEW', 'DIRECTRICE', 20, 'A_EXAMINER', false, false),
  ('a1000000-0000-4000-8000-000000000030', 'a1000000-0000-4000-8000-000000000001', 'DECISION', 'Décision / Imputation', 'DECISION', 'DIRECTRICE', 30, 'IMPUTE', false, false),
  ('a1000000-0000-4000-8000-000000000040', 'a1000000-0000-4000-8000-000000000001', 'AFFECTATION', 'Transmission aux unités', 'ASSIGNMENT', 'SECRETAIRE_COURRIER', 40, 'IMPUTE', false, false),
  ('a1000000-0000-4000-8000-000000000050', 'a1000000-0000-4000-8000-000000000001', 'TRAITEMENT', 'Traitement unité', 'TASK', 'CHEF_UNITE', 50, 'EN_TRAITEMENT', false, false),
  ('a1000000-0000-4000-8000-000000000060', 'a1000000-0000-4000-8000-000000000001', 'CORRECTION', 'Retour correction Secrétariat', 'TASK', 'SECRETAIRE_COURRIER', 25, 'RETOUR_SECRETARIAT', false, false),
  ('a1000000-0000-4000-8000-000000000070', 'a1000000-0000-4000-8000-000000000001', 'CLOTURE', 'Clôture', 'CLOSURE', null, 90, 'TERMINE', false, true),
  ('a1000000-0000-4000-8000-000000000080', 'a1000000-0000-4000-8000-000000000001', 'REJET', 'Rejeté / Classé', 'CLOSURE', 'DIRECTRICE', 95, 'REJETE', false, true)
on conflict (template_id, code) do update set
  label = excluded.label,
  step_type = excluded.step_type,
  role_hint = excluded.role_hint,
  sort_order = excluded.sort_order,
  maps_to_status = excluded.maps_to_status,
  is_initial = excluded.is_initial,
  is_terminal = excluded.is_terminal;

-- Transitions
insert into public.workflow_transitions (id, template_id, from_step_id, to_step_id, action_code, label, required_permission, requires_reason, side_effects, sort_order) values
  ('a1000000-0000-4000-8000-000000000101', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000010', 'a1000000-0000-4000-8000-000000000020',
   'TRANSMETTRE_EXAMEN', 'Transmettre à la Directrice', 'courrier.entrant.transmettre_examen', false, '[]'::jsonb, 1),

  ('a1000000-0000-4000-8000-000000000102', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000030',
   'IMPUTER', 'Imputer aux unités', 'courrier.imputer', false, '["CREATE_ASSIGNMENTS","RECORD_DECISION"]'::jsonb, 1),

  ('a1000000-0000-4000-8000-000000000103', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000080',
   'REJETER', 'Rejeter le courrier', 'courrier.decider', true, '["RECORD_DECISION"]'::jsonb, 2),

  ('a1000000-0000-4000-8000-000000000104', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000080',
   'CLASSER', 'Classer directement', 'courrier.classer_directement', false, '["RECORD_DECISION"]'::jsonb, 3),

  ('a1000000-0000-4000-8000-000000000105', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000060',
   'RETOUR_CORRECTION', 'Retourner pour correction', 'courrier.retourner_correction', true, '["RECORD_DECISION"]'::jsonb, 4),

  ('a1000000-0000-4000-8000-000000000106', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000020', 'a1000000-0000-4000-8000-000000000030',
   'VISER_SIGNER', 'Viser / Signer puis imputer', 'signature.appliquer', false, '["APPLY_SIGNATURE","RECORD_DECISION","CREATE_ASSIGNMENTS"]'::jsonb, 5),

  ('a1000000-0000-4000-8000-000000000107', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000060', 'a1000000-0000-4000-8000-000000000020',
   'RESUMETTRE_EXAMEN', 'Resoummettre après correction', 'courrier.entrant.transmettre_examen', false, '[]'::jsonb, 1),

  ('a1000000-0000-4000-8000-000000000108', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000030', 'a1000000-0000-4000-8000-000000000040',
   'TRANSMETTRE_UNITES', 'Transmettre aux unités', 'affectation.creer', false, '[]'::jsonb, 1),

  ('a1000000-0000-4000-8000-000000000109', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000040', 'a1000000-0000-4000-8000-000000000050',
   'ACCUSER_RECEPTION', 'Accuser réception', 'affectation.accuser_reception', false, '["UPDATE_ASSIGNMENT"]'::jsonb, 1),

  ('a1000000-0000-4000-8000-000000000110', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000050', 'a1000000-0000-4000-8000-000000000050',
   'PRENDRE_EN_CHARGE', 'Prendre en charge', 'affectation.prendre_en_charge', false, '["UPDATE_ASSIGNMENT"]'::jsonb, 1),

  ('a1000000-0000-4000-8000-000000000111', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000040', 'a1000000-0000-4000-8000-000000000020',
   'SIGNALER_ERREUR', 'Signaler erreur d''affectation', 'affectation.signaler_erreur', true, '["UPDATE_ASSIGNMENT"]'::jsonb, 2),

  ('a1000000-0000-4000-8000-000000000112', 'a1000000-0000-4000-8000-000000000001',
   'a1000000-0000-4000-8000-000000000050', 'a1000000-0000-4000-8000-000000000070',
   'TERMINER_TRAITEMENT', 'Terminer le traitement', 'traitement.terminer', false, '["COMPLETE_ASSIGNMENT"]'::jsonb, 1)
on conflict (template_id, from_step_id, action_code) do update set
  label = excluded.label,
  to_step_id = excluded.to_step_id,
  required_permission = excluded.required_permission,
  requires_reason = excluded.requires_reason,
  side_effects = excluded.side_effects,
  sort_order = excluded.sort_order;

-- Lier tous les types actifs au circuit générique (MVP)
update public.courier_types
set default_workflow_id = 'a1000000-0000-4000-8000-000000000001',
    default_workflow_name = 'Circuit générique courrier entrant'
where active = true;
