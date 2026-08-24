-- Les comptes rendus de consigne et de clôture sont facultatifs, y compris
-- pour les affectations créées avant cette évolution.
update public.assignment_instruction_actions
set requires_report = false
where requires_report = true;
