-- Description libre des courriers sortants, saisie par le secrétariat.
alter table public.couriers
  add column if not exists description text;
