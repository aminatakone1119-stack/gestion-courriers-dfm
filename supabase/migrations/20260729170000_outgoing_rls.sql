-- Autoriser l'expédition sortante (update statut TERMINE)
drop policy if exists couriers_update on public.couriers;
create policy couriers_update on public.couriers
  for update using (
    public.has_permission('courrier.entrant.enregistrer')
    or public.has_permission('courrier.entrant.transmettre_examen')
    or public.has_permission('courrier.examiner')
    or public.has_permission('courrier.decider')
    or public.has_permission('courrier.imputer')
    or public.has_permission('courrier.sortant.enregistrer')
    or public.has_permission('courrier.sortant.expedier')
  );
