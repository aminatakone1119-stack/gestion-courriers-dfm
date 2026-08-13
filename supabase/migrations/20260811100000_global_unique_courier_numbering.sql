-- Un numéro interne unique et continu pour tout courrier entrant ou sortant.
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
  v_sequence_key text := 'COURRIER';
begin
  insert into public.numbering_sequences (sequence_key, year, suffix, pad_length, next_number)
  values (v_sequence_key, p_year, 'DFM-MTFPDS', 4, 1)
  on conflict (sequence_key, year) do nothing;

  update public.numbering_sequences
  set next_number = next_number + 1, pad_length = 4
  where sequence_key = v_sequence_key and year = p_year
  returning next_number - 1, suffix, pad_length into v_next, v_suffix, v_pad;

  return p_year::text || '/N°' || lpad(v_next::text, v_pad, '0') || '/' || v_suffix;
end;
$$;
