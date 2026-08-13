-- Aligne les politiques RLS sur les affectations visibles dans l'application.
-- Une affectation peut être prise en charge par son unité, son destinataire
-- nominatif, la Directrice, le super-administrateur, ou le secrétariat courrier
-- lorsqu'elle est adressée au Secrétariat particulier.
drop policy if exists assignments_unit_take_charge on public.assignments;

create policy assignments_unit_take_charge on public.assignments
  for update using (
    exists (
      select 1
      from public.profiles p
      join public.user_roles ur on ur.user_id = p.id
      join public.roles r on r.id = ur.role_id
      where p.id = auth.uid()
        and p.active = true
        and (
          p.unit_id = assignments.unit_id
          or assignments.assigned_user_id = p.id
          or r.code in ('DIRECTRICE', 'SUPER_ADMIN')
          or (r.code = 'SECRETAIRE_COURRIER' and assignments.unit_id = 'SECRETARIAT_PARTICULIER')
        )
    )
  )
  with check (
    exists (
      select 1
      from public.profiles p
      join public.user_roles ur on ur.user_id = p.id
      join public.roles r on r.id = ur.role_id
      where p.id = auth.uid()
        and p.active = true
        and (
          p.unit_id = assignments.unit_id
          or assignments.assigned_user_id = p.id
          or r.code in ('DIRECTRICE', 'SUPER_ADMIN')
          or (r.code = 'SECRETAIRE_COURRIER' and assignments.unit_id = 'SECRETARIAT_PARTICULIER')
        )
    )
  );

-- La clôture met aussi à jour le statut du courrier parent. La même portée
-- d'affectation doit donc être reconnue par la politique des courriers.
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
      select 1
      from public.assignments a
      join public.profiles p on p.id = auth.uid()
      where a.courier_id = couriers.id
        and p.active = true
        and (a.unit_id = p.unit_id or a.assigned_user_id = p.id)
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
      select 1
      from public.assignments a
      join public.profiles p on p.id = auth.uid()
      where a.courier_id = couriers.id
        and p.active = true
        and (a.unit_id = p.unit_id or a.assigned_user_id = p.id)
    )
  );
