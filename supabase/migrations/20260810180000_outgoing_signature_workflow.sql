-- Circuit des courriers sortants : signature puis transmission.
alter type public.courier_status add value if not exists 'PRET_EXPEDITION';
alter type public.courier_status add value if not exists 'TRANSMIS_UNITES';
