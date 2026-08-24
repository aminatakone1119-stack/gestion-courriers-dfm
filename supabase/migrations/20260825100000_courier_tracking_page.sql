-- Requête spécialisée du module Suivi : une page légère, filtrée et triée
-- avant transfert. Aucune pièce jointe, décision ou URL Storage n'est renvoyée.
create or replace function public.get_courier_tracking_page(
  p_page integer default 1,
  p_page_size integer default 20,
  p_search text default null,
  p_direction text default 'ALL',
  p_status text default 'ALL',
  p_unit_id text default null,
  p_priority text default 'ALL',
  p_deadline_state text default 'ALL',
  p_sort text default 'RECENT'
) returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_page integer := greatest(coalesce(p_page, 1), 1);
  v_page_size integer := least(greatest(coalesce(p_page_size, 20), 1), 100);
  v_offset integer;
  v_result jsonb;
begin
  if auth.role() <> 'service_role' and not public.is_active_profile() then
    raise exception 'Accès refusé';
  end if;
  if p_direction not in ('ALL','ENTRANT','SORTANT') then raise exception 'Direction invalide'; end if;
  if p_deadline_state not in ('ALL','NONE','UPCOMING','TODAY','OVERDUE') then raise exception 'Échéance invalide'; end if;
  if p_sort not in ('RECENT','OLDEST','DEADLINE','PRIORITY','LAST_ACTIVITY') then raise exception 'Tri invalide'; end if;
  v_offset := (v_page - 1) * v_page_size;

  with base as (
    select c.id, c.internal_number, c.subject, coalesce(c.sender,'') sender, c.recipient_external,
      c.direction::text direction, c.status::text status, c.priority::text priority,
      c.current_step, c.reception_date, c.created_at, c.updated_at, c.deadline, c.closed_at,
      a.unit_id current_unit_id, u.name current_unit_label, a.status::text assignment_status,
      greatest(c.updated_at, coalesce(a.completed_at, a.acknowledged_at, a.assigned_at, c.updated_at)) last_activity_at
    from public.couriers c
    left join lateral (
      select x.* from public.assignments x where x.courier_id = c.id
      order by case when x.status in ('ASSIGNEE','RECUE','EN_COURS') then 0 else 1 end,
        coalesce(x.completed_at, x.acknowledged_at, x.assigned_at) desc
      limit 1
    ) a on true
    left join public.organizational_units u on u.id = a.unit_id
    where (p_direction = 'ALL' or c.direction::text = p_direction)
      and (p_status = 'ALL' or c.status::text = p_status)
      and (p_priority = 'ALL' or c.priority::text = p_priority)
      and (p_unit_id is null or p_unit_id = '' or a.unit_id = p_unit_id)
      and (coalesce(trim(p_search),'') = '' or c.internal_number ilike '%'||trim(p_search)||'%'
        or c.subject ilike '%'||trim(p_search)||'%' or coalesce(c.sender,'') ilike '%'||trim(p_search)||'%'
        or coalesce(c.recipient_external,'') ilike '%'||trim(p_search)||'%'
        or coalesce(c.external_reference,'') ilike '%'||trim(p_search)||'%' or coalesce(u.name,'') ilike '%'||trim(p_search)||'%')
      and (p_deadline_state = 'ALL' or (p_deadline_state = 'NONE' and c.deadline is null)
        or (p_deadline_state = 'TODAY' and c.deadline = current_date)
        or (p_deadline_state = 'OVERDUE' and c.deadline < current_date and c.status not in ('TERMINE','ARCHIVE','REJETE'))
        or (p_deadline_state = 'UPCOMING' and c.deadline > current_date and c.status not in ('TERMINE','ARCHIVE','REJETE')))
      and (auth.role() = 'service_role'
        or (c.direction = 'ENTRANT' and (public.has_permission('courrier.entrant.lire') or public.has_permission('courrier.examiner')))
        or (c.direction = 'SORTANT' and (public.has_permission('courrier.sortant.lire') or public.has_permission('signature.appliquer'))))
      and not (c.direction = 'ENTRANT' and c.status = 'ENREGISTRE' and exists (
        select 1 from public.user_roles ur join public.roles r on r.id=ur.role_id
        where ur.user_id=auth.uid() and r.code in ('DIRECTRICE','DFM_ADJOINTE')
      ))
  ), ordered as (
    select *, count(*) over() total_count from base
    order by
      case when p_sort='OLDEST' then created_at end asc,
      case when p_sort='DEADLINE' then deadline end asc nulls last,
      case when p_sort='PRIORITY' then case priority when 'TRES_URGENTE' then 1 when 'URGENTE' then 2 else 3 end end asc,
      case when p_sort='LAST_ACTIVITY' then last_activity_at end desc,
      case when p_sort='RECENT' then created_at end desc,
      created_at desc
    limit v_page_size offset v_offset
  ), totals as (select count(*) n from base), stats as (
    select count(*) filter(where status not in ('TERMINE','ARCHIVE','REJETE')) active,
      count(*) filter(where status='A_EXAMINER') pending_review,
      count(*) filter(where deadline < current_date and status not in ('TERMINE','ARCHIVE','REJETE')) overdue,
      count(*) filter(where status='EN_ATTENTE_SIGNATURE') pending_signature,
      count(*) filter(where status in ('TERMINE','ARCHIVE')) completed,
      count(*) filter(where status='ENREGISTRE') registered,
      count(*) filter(where status in ('A_EXAMINER','IMPUTE','EN_TRAITEMENT','TRANSMIS_UNITES')) transmitted,
      count(*) filter(where status in ('IMPUTE','EN_TRAITEMENT','TRANSMIS_UNITES')) in_processing from base
  )
  select jsonb_build_object(
    'items', coalesce((select jsonb_agg(to_jsonb(o)-'total_count') from ordered o),'[]'::jsonb),
    'total', (select n from totals), 'page', v_page, 'pageSize', v_page_size,
    'stats', jsonb_build_object('active',s.active,'pendingReview',s.pending_review,'overdue',s.overdue,'pendingSignature',s.pending_signature,'completed',s.completed,'registered',s.registered,'transmitted',s.transmitted,'inProcessing',s.in_processing)
  ) into v_result from stats s;
  return v_result;
end;
$$;

revoke all on function public.get_courier_tracking_page(integer,integer,text,text,text,text,text,text,text) from public;
grant execute on function public.get_courier_tracking_page(integer,integer,text,text,text,text,text,text,text) to authenticated, service_role;
