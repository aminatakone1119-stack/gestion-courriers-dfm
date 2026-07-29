-- Ajustement: après imputation, atterrir directement sur AFFECTATION (unités)
update public.workflow_transitions
set to_step_id = 'a1000000-0000-4000-8000-000000000040'
where id in (
  'a1000000-0000-4000-8000-000000000102',
  'a1000000-0000-4000-8000-000000000106'
);
