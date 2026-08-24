-- Suites annuelles indépendantes : le préfixe E distingue les entrants tandis
-- que les sortants suivent exactement N°AAAA-0001/DFM-MTFPDS.
create or replace function public.next_internal_number(
  p_sequence_key text default 'ENTRANT',
  p_year integer default extract(year from now())::integer
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
  v_suffix text;
  v_pad integer;
begin
  if p_sequence_key not in ('ENTRANT', 'SORTANT') then
    raise exception 'Sequence de courrier invalide: %', p_sequence_key;
  end if;

  insert into public.numbering_sequences (sequence_key, year, suffix, pad_length, next_number)
  values (p_sequence_key, p_year, 'DFM-MTFPDS', 4, 1)
  on conflict (sequence_key, year) do nothing;

  update public.numbering_sequences
  set next_number = next_number + 1, pad_length = 4
  where sequence_key = p_sequence_key and year = p_year
  returning next_number - 1, suffix, pad_length into v_next, v_suffix, v_pad;

  return case p_sequence_key
    when 'SORTANT' then 'N°' || p_year || '-' || lpad(v_next::text, v_pad, '0') || '/' || v_suffix
    else 'N°' || p_year || '-E' || lpad(v_next::text, v_pad, '0') || '/' || v_suffix
  end;
end;
$$;

-- Préfixes temporaires pour éviter les collisions avec les anciennes références.
update public.couriers
set internal_number = '__RENUMBER__' || id::text;

with ranked as (
  select id, direction,
    extract(year from coalesce(document_date, reception_date, created_at::date))::integer as number_year,
    row_number() over (
      partition by direction, extract(year from coalesce(document_date, reception_date, created_at::date))
      order by created_at, id
    ) as number_rank
  from public.couriers
)
update public.couriers c
set internal_number = case ranked.direction
  when 'SORTANT' then 'N°' || ranked.number_year || '-' || lpad(ranked.number_rank::text, 4, '0') || '/DFM-MTFPDS'
  else 'N°' || ranked.number_year || '-E' || lpad(ranked.number_rank::text, 4, '0') || '/DFM-MTFPDS'
end
from ranked
where c.id = ranked.id;

insert into public.numbering_sequences (sequence_key, year, suffix, pad_length, next_number)
select direction, number_year, 'DFM-MTFPDS', 4, max(number_rank) + 1
from (
  select direction,
    extract(year from coalesce(document_date, reception_date, created_at::date))::integer as number_year,
    row_number() over (
      partition by direction, extract(year from coalesce(document_date, reception_date, created_at::date))
      order by created_at, id
    ) as number_rank
  from public.couriers
) ranked
group by direction, number_year
on conflict (sequence_key, year) do update
set suffix = excluded.suffix, pad_length = excluded.pad_length, next_number = excluded.next_number;
