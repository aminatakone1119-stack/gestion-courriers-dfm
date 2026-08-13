-- Rend les deux suites immédiatement reconnaissables : CE (courrier entrant)
-- et CS (courrier sortant). Chaque direction conserve son compteur annuel.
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
  v_direction_code text;
begin
  v_direction_code := case p_sequence_key
    when 'ENTRANT' then 'CE'
    when 'SORTANT' then 'CS'
    else null
  end;

  if v_direction_code is null then
    raise exception 'Sequence de courrier invalide: %', p_sequence_key;
  end if;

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

  return p_year::text || '/' || v_direction_code || '/N°'
    || lpad(v_next::text, v_pad, '0') || '/' || v_suffix;
end;
$$;

-- Met également au nouveau format les références déjà enregistrées, sans
-- changer leur année ni leur rang dans la suite correspondante.
update public.couriers
set internal_number = split_part(internal_number, '/', 1)
  || '/' || case direction when 'ENTRANT' then 'CE' else 'CS' end
  || '/N°' || lpad((regexp_match(internal_number, '(\d+)(?!.*\d)'))[1], 4, '0')
  || '/DFM-MTFPDS'
where internal_number !~ '^\d{4}/(CE|CS)/N°\d{4}/';
