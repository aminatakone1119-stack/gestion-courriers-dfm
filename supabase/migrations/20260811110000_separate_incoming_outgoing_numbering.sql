-- Les courriers entrants et sortants ont chacun leur propre suite annuelle.
-- Ainsi, un entrant et un sortant peuvent tous deux porter le numero 0001.
alter table public.couriers
  drop constraint if exists couriers_internal_number_key;

alter table public.couriers
  drop constraint if exists couriers_direction_internal_number_key;

alter table public.couriers
  add constraint couriers_direction_internal_number_key unique (direction, internal_number);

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
  insert into public.numbering_sequences (sequence_key, year, suffix, pad_length, next_number)
  values (p_sequence_key, p_year, 'DFM-MTFPDS', 4, 1)
  on conflict (sequence_key, year) do nothing;

  update public.numbering_sequences
  set next_number = next_number + 1,
      pad_length = 4
  where sequence_key = p_sequence_key and year = p_year
  returning next_number - 1, suffix, pad_length into v_next, v_suffix, v_pad;

  if v_next is null then
    raise exception 'Sequence introuvable: % %', p_sequence_key, p_year;
  end if;

  return p_year::text || '/N°' || lpad(v_next::text, v_pad, '0') || '/' || v_suffix;
end;
$$;

-- Les neuf courriers de démonstration déjà créés sont renumérotés par catégorie.
with outgoing as (
  select id, row_number() over (order by created_at, id) as row_number
  from public.couriers
  where direction = 'SORTANT' and status = 'ENREGISTRE'
)
update public.couriers as courier
set internal_number = '2026/N°' || lpad(outgoing.row_number::text, 4, '0') || '/DFM-MTFPDS'
from outgoing
where courier.id = outgoing.id;

insert into public.numbering_sequences (sequence_key, year, suffix, pad_length, next_number)
values
  ('ENTRANT', 2026, 'DFM-MTFPDS', 4, 5),
  ('SORTANT', 2026, 'DFM-MTFPDS', 4, 6)
on conflict (sequence_key, year) do update
set suffix = excluded.suffix,
    pad_length = excluded.pad_length,
    next_number = excluded.next_number;
