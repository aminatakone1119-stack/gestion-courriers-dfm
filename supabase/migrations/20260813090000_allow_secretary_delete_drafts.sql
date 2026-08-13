-- Seuls les courriers entrants encore enregistrés ou rejetés peuvent être supprimés
-- par la secrétaire qui les a enregistrés.
create policy couriers_delete_secretary_drafts on public.couriers
  for delete using (
    registered_by = auth.uid()
    and status in ('ENREGISTRE', 'REJETE')
    and public.has_permission('courrier.entrant.modifier_brouillon')
  );
