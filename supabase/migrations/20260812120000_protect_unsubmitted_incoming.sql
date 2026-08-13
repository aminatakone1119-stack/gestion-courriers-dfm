-- Keep newly registered incoming couriers inside the secretariat until an
-- explicit TRANSMETTRE_EXAMEN transition is recorded.

drop policy if exists couriers_select on public.couriers;
create policy couriers_select on public.couriers
  for select using (
    public.is_active_profile()
    and (
      public.has_permission('courrier.entrant.lire')
      or public.has_permission('courrier.sortant.lire')
      or public.has_permission('courrier.examiner')
      or public.has_permission('dashboard.organisation.lire')
    )
    and (
      direction <> 'ENTRANT'
      or status <> 'ENREGISTRE'
      or registered_by = auth.uid()
      or public.has_permission('courrier.entrant.transmettre_examen')
    )
  );

-- Repair only records for which no explicit transmission was ever audited.
update public.couriers c
set
  status = 'ENREGISTRE',
  current_step = 'Enregistre - En attente de transmission',
  updated_at = now()
where c.direction = 'ENTRANT'
  and c.status = 'A_EXAMINER'
  and not exists (
    select 1
    from public.audit_logs a
    where a.resource_id = c.id::text
      and a.action in ('WF_TRANSMETTRE_EXAMEN', 'COURIER_SUBMITTED_FOR_REVIEW')
  );
