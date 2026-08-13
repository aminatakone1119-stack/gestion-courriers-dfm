-- Référence attendue : 2026/N°0001/DFM-MTFPDS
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
  insert into public.numbering_sequences (sequence_key, year, suffix, next_number)
  values (p_sequence_key, p_year, 'DFM-MTFPDS', 1)
  on conflict (sequence_key, year) do nothing;

  update public.numbering_sequences
  set next_number = next_number + 1
  where sequence_key = p_sequence_key and year = p_year
  returning next_number - 1, suffix, pad_length
  into v_next, v_suffix, v_pad;

  if v_next is null then
    raise exception 'Séquence introuvable: % %', p_sequence_key, p_year;
  end if;

  return p_year::text || '/N°' || lpad(v_next::text, v_pad, '0') || '/' || v_suffix;
end;
$$;
