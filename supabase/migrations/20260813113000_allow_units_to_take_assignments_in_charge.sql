-- Les unités de traitement doivent pouvoir faire avancer leur propre
-- affectation de « ASSIGNEE » à « EN_COURS ». Cette permission manquait dans
-- la politique de mise à jour des courriers, ce qui bloquait le bouton
-- « Prendre en charge » malgré une affectation valide.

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
    or public.has_permission('affectation.prendre_en_charge')
    or public.has_permission('traitement.mettre_a_jour')
    or public.has_permission('traitement.terminer')
    or exists (
      select 1 from public.assignments a
      join public.profiles p on p.id = auth.uid()
      where a.courier_id = couriers.id and a.unit_id = p.unit_id
    )
  )
  with check (
    public.has_permission('courrier.entrant.enregistrer')
    or public.has_permission('courrier.entrant.transmettre_examen')
    or public.has_permission('courrier.examiner')
    or public.has_permission('courrier.decider')
    or public.has_permission('courrier.imputer')
    or public.has_permission('courrier.sortant.enregistrer')
    or public.has_permission('courrier.sortant.expedier')
    or public.has_permission('affectation.prendre_en_charge')
    or public.has_permission('traitement.mettre_a_jour')
    or public.has_permission('traitement.terminer')
    or exists (
      select 1 from public.assignments a
      join public.profiles p on p.id = auth.uid()
      where a.courier_id = couriers.id and a.unit_id = p.unit_id
    )
  );

drop policy if exists assignments_unit_take_charge on public.assignments;
create policy assignments_unit_take_charge on public.assignments
  for update using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.unit_id = assignments.unit_id and p.active = true
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.unit_id = assignments.unit_id and p.active = true
    )
  );
