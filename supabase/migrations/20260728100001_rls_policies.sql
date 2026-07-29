-- RLS de base — filet de sécurité. Les guards applicatifs restent obligatoires (RULES.md).

alter table public.organizational_units enable row level security;
alter table public.profiles enable row level security;
alter table public.user_unit_memberships enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_permissions enable row level security;
alter table public.instruction_definitions enable row level security;
alter table public.courier_types enable row level security;
alter table public.numbering_sequences enable row level security;
alter table public.couriers enable row level security;
alter table public.courier_documents enable row level security;
alter table public.decisions enable row level security;
alter table public.decision_instructions enable row level security;
alter table public.assignments enable row level security;
alter table public.audit_logs enable row level security;

-- Référentiels lisibles par profil actif
create policy units_select on public.organizational_units
  for select using (public.is_active_profile());

create policy units_write on public.organizational_units
  for all using (public.has_permission('unite.gerer'))
  with check (public.has_permission('unite.gerer'));

create policy roles_select on public.roles
  for select using (public.is_active_profile());

create policy permissions_select on public.permissions
  for select using (public.is_active_profile());

create policy role_permissions_select on public.role_permissions
  for select using (public.is_active_profile());

create policy instructions_select on public.instruction_definitions
  for select using (public.is_active_profile());

create policy courier_types_select on public.courier_types
  for select using (public.is_active_profile());

create policy courier_types_write on public.courier_types
  for all using (public.has_permission('type_courrier.gerer'))
  with check (public.has_permission('type_courrier.gerer'));

-- Profils
create policy profiles_select on public.profiles
  for select using (
    public.is_active_profile()
    and (
      id = auth.uid()
      or public.has_permission('utilisateur.lire')
    )
  );

create policy profiles_update_self on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_admin on public.profiles
  for all using (public.has_permission('utilisateur.modifier'))
  with check (public.has_permission('utilisateur.modifier'));

create policy user_roles_select on public.user_roles
  for select using (
    user_id = auth.uid() or public.has_permission('utilisateur.lire')
  );

create policy user_roles_admin on public.user_roles
  for all using (public.has_permission('role.gerer') or public.has_permission('permission.attribuer'))
  with check (public.has_permission('role.gerer') or public.has_permission('permission.attribuer'));

create policy user_permissions_select on public.user_permissions
  for select using (
    user_id = auth.uid() or public.has_permission('utilisateur.lire')
  );

create policy user_permissions_admin on public.user_permissions
  for all using (public.has_permission('permission.attribuer'))
  with check (public.has_permission('permission.attribuer'));

create policy memberships_select on public.user_unit_memberships
  for select using (
    user_id = auth.uid() or public.has_permission('utilisateur.lire')
  );

-- Courriers (lecture large MVP ; écriture permissionnée — scopes affinés ensuite)
create policy couriers_select on public.couriers
  for select using (
    public.is_active_profile()
    and (
      public.has_permission('courrier.entrant.lire')
      or public.has_permission('courrier.sortant.lire')
      or public.has_permission('courrier.examiner')
      or public.has_permission('dashboard.organisation.lire')
    )
  );

create policy couriers_insert on public.couriers
  for insert with check (
    public.has_permission('courrier.entrant.creer')
    or public.has_permission('courrier.sortant.creer')
  );

create policy couriers_update on public.couriers
  for update using (
    public.has_permission('courrier.entrant.enregistrer')
    or public.has_permission('courrier.entrant.transmettre_examen')
    or public.has_permission('courrier.examiner')
    or public.has_permission('courrier.decider')
    or public.has_permission('courrier.imputer')
    or public.has_permission('courrier.sortant.enregistrer')
  );

create policy documents_select on public.courier_documents
  for select using (public.is_active_profile());

create policy documents_insert on public.courier_documents
  for insert with check (public.is_active_profile());

create policy decisions_select on public.decisions
  for select using (public.is_active_profile());

create policy decisions_insert on public.decisions
  for insert with check (
    public.has_permission('courrier.decider')
    or public.has_permission('courrier.imputer')
  );

create policy decision_instructions_all on public.decision_instructions
  for all using (public.is_active_profile())
  with check (public.is_active_profile());

create policy assignments_select on public.assignments
  for select using (public.is_active_profile());

create policy assignments_write on public.assignments
  for all using (
    public.has_permission('affectation.creer')
    or public.has_permission('affectation.accuser_reception')
    or public.has_permission('affectation.prendre_en_charge')
    or public.has_permission('affectation.signaler_erreur')
    or public.has_permission('traitement.terminer')
  )
  with check (
    public.has_permission('affectation.creer')
    or public.has_permission('affectation.accuser_reception')
    or public.has_permission('affectation.prendre_en_charge')
    or public.has_permission('affectation.signaler_erreur')
    or public.has_permission('traitement.terminer')
  );

create policy numbering_select on public.numbering_sequences
  for select using (public.has_permission('parametre.gerer') or public.has_permission('courrier.entrant.creer'));

create policy audit_select on public.audit_logs
  for select using (public.has_permission('audit.lire'));

create policy audit_insert on public.audit_logs
  for insert with check (public.is_active_profile());

-- Storage buckets (création idempotente via insert si table storage.buckets accessible)
insert into storage.buckets (id, name, public)
values
  ('incoming-documents', 'incoming-documents', false),
  ('outgoing-documents', 'outgoing-documents', false),
  ('signatures', 'signatures', false),
  ('proofs', 'proofs', false)
on conflict (id) do nothing;

create policy storage_incoming_read on storage.objects
  for select using (
    bucket_id = 'incoming-documents' and public.is_active_profile()
  );

create policy storage_incoming_write on storage.objects
  for insert with check (
    bucket_id = 'incoming-documents'
    and (public.has_permission('courrier.entrant.creer') or public.has_permission('traitement.ajouter_document'))
  );

create policy storage_outgoing_read on storage.objects
  for select using (
    bucket_id = 'outgoing-documents' and public.is_active_profile()
  );

create policy storage_outgoing_write on storage.objects
  for insert with check (
    bucket_id = 'outgoing-documents'
    and public.has_permission('courrier.sortant.creer')
  );

create policy storage_signatures on storage.objects
  for all using (
    bucket_id = 'signatures'
    and (auth.uid()::text = (storage.foldername(name))[1] or public.has_permission('signature.auditer'))
  )
  with check (
    bucket_id = 'signatures'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy storage_proofs on storage.objects
  for all using (
    bucket_id = 'proofs' and public.is_active_profile()
  )
  with check (
    bucket_id = 'proofs'
    and public.has_permission('traitement.ajouter_document')
  );
