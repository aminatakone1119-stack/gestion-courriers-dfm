-- Vocabulaire affiché aux unités : cette étape lance réellement le traitement.
update public.permissions
set description = 'Prendre en charge une affectation'
where code = 'affectation.accuser_reception';

update public.workflow_transitions
set label = 'Prendre connaissance'
where action_code = 'ACCUSER_RECEPTION';
