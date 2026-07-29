-- DFM Courrier — schéma initial (aligné DATA_MODEL.md + lib/types.ts)
-- Hypothèses P0 encore ouvertes : format numérotation, organigramme, états finaux.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.unit_type as enum (
    'DIRECTION', 'DIVISION', 'SECTION', 'REGIE', 'SECRETARIAT', 'CENTRE'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.permission_effect as enum ('ALLOW', 'DENY');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.scope_type as enum (
    'OWN', 'ASSIGNED', 'UNIT', 'UNIT_TREE', 'ORGANIZATION', 'SPECIFIC'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.courier_direction as enum ('ENTRANT', 'SORTANT');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.courier_status as enum (
    'BROUILLON', 'ENREGISTRE', 'A_EXAMINER', 'IMPUTE', 'EN_TRAITEMENT',
    'RETOUR_SECRETARIAT', 'EN_ATTENTE_SIGNATURE', 'TERMINE', 'REJETE', 'ARCHIVE'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.priority_level as enum ('NORMALE', 'URGENTE', 'TRES_URGENTE');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.confidentiality_level as enum ('PUBLIC', 'RESTREINT', 'CONFIDENTIEL');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.document_category as enum (
    'ORIGINAL', 'PIECE_JOINTE', 'REPONSE', 'PROGRAMME_STAGE', 'VERSION_SIGNEE', 'PREUVE'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.decision_type as enum (
    'APPROUVE', 'REJETE', 'IMPUTE', 'VISER_SIGNER', 'CORRECTION_REQUISE', 'CLASSER_DIRECTEMENT'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.assignment_status as enum (
    'ASSIGNEE', 'RECUE', 'EN_COURS', 'TERMINEE', 'REJETEE_ERREUR'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.instruction_category as enum (
    'PRIORITE', 'TASK', 'INFORMATION', 'CLOSURE', 'REMINDER'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Organisation
-- ---------------------------------------------------------------------------
create table if not exists public.organizational_units (
  id text primary key,
  code text not null unique,
  name text not null,
  type public.unit_type not null,
  parent_id text references public.organizational_units(id) on delete set null,
  head_user_id uuid,
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  phone text,
  unit_id text references public.organizational_units(id) on delete set null,
  active boolean not null default true,
  has_active_signature boolean not null default false,
  signature_path text,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.organizational_units
  drop constraint if exists organizational_units_head_user_id_fkey;
alter table public.organizational_units
  add constraint organizational_units_head_user_id_fkey
  foreign key (head_user_id) references public.profiles(id) on delete set null;

create table if not exists public.user_unit_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  unit_id text not null references public.organizational_units(id) on delete cascade,
  function_label text,
  is_primary boolean not null default false,
  valid_from date,
  valid_to date,
  created_at timestamptz not null default now(),
  unique (user_id, unit_id)
);

-- ---------------------------------------------------------------------------
-- RBAC
-- ---------------------------------------------------------------------------
create table if not exists public.roles (
  id text primary key,
  code text not null unique,
  label text not null,
  description text,
  is_system boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  code text primary key,
  domain text not null,
  action text not null,
  description text not null
);

create table if not exists public.role_permissions (
  role_id text not null references public.roles(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  default_scope public.scope_type not null default 'ORGANIZATION',
  primary key (role_id, permission_code)
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id text not null references public.roles(id) on delete cascade,
  unit_id text references public.organizational_units(id) on delete set null,
  valid_from timestamptz,
  valid_to timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, role_id)
);

create table if not exists public.user_permissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  permission_code text not null references public.permissions(code) on delete cascade,
  effect public.permission_effect not null,
  scope public.scope_type not null default 'ORGANIZATION',
  reason text,
  granted_by uuid references public.profiles(id) on delete set null,
  valid_from timestamptz,
  valid_to timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_user_permissions_user on public.user_permissions(user_id);
create index if not exists idx_user_roles_user on public.user_roles(user_id);

-- ---------------------------------------------------------------------------
-- Référentiels
-- ---------------------------------------------------------------------------
create table if not exists public.instruction_definitions (
  code text primary key,
  label text not null,
  category public.instruction_category not null,
  description text,
  active boolean not null default true
);

create table if not exists public.courier_types (
  id text primary key,
  code text not null unique,
  name text not null,
  direction public.courier_direction,
  default_priority public.priority_level not null default 'NORMALE',
  required_documents jsonb not null default '[]'::jsonb,
  default_workflow_name text,
  default_instructions text[] not null default '{}',
  default_units text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.numbering_sequences (
  id uuid primary key default gen_random_uuid(),
  sequence_key text not null,
  year integer not null,
  prefix text not null default '',
  suffix text not null default 'DFM-MTFPDS',
  next_number integer not null default 1,
  pad_length integer not null default 6,
  active boolean not null default true,
  unique (sequence_key, year)
);

-- ---------------------------------------------------------------------------
-- Courriers
-- ---------------------------------------------------------------------------
create table if not exists public.couriers (
  id uuid primary key default gen_random_uuid(),
  direction public.courier_direction not null,
  internal_number text not null unique,
  external_reference text,
  reception_date date,
  document_date date,
  sender text,
  recipient_external text,
  subject text not null,
  courier_type text not null,
  priority public.priority_level not null default 'NORMALE',
  confidentiality public.confidentiality_level not null default 'PUBLIC',
  status public.courier_status not null default 'BROUILLON',
  registered_by uuid references public.profiles(id) on delete set null,
  origin_unit_id text references public.organizational_units(id) on delete set null,
  current_step text,
  deadline date,
  linked_courier_id uuid references public.couriers(id) on delete set null,
  closed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_couriers_status on public.couriers(status);
create index if not exists idx_couriers_direction on public.couriers(direction);
create index if not exists idx_couriers_internal_number on public.couriers(internal_number);

create table if not exists public.courier_documents (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null references public.couriers(id) on delete cascade,
  title text not null,
  category public.document_category not null,
  file_name text not null,
  file_size bigint not null default 0,
  mime_type text not null,
  storage_path text not null,
  version integer not null default 1,
  signed_by uuid references public.profiles(id) on delete set null,
  signed_at timestamptz,
  content_hash text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  uploaded_at timestamptz not null default now()
);

create table if not exists public.decisions (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null references public.couriers(id) on delete cascade,
  reviewed_by uuid not null references public.profiles(id) on delete restrict,
  reviewer_role text,
  decision_type public.decision_type not null,
  priority public.priority_level not null default 'NORMALE',
  deadline date,
  observation_dfm_adjoint text,
  observation_dfm text,
  rejection_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.decision_instructions (
  decision_id uuid not null references public.decisions(id) on delete cascade,
  instruction_code text not null references public.instruction_definitions(code) on delete restrict,
  primary key (decision_id, instruction_code)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null references public.couriers(id) on delete cascade,
  decision_id uuid references public.decisions(id) on delete set null,
  unit_id text not null references public.organizational_units(id) on delete restrict,
  assigned_user_id uuid references public.profiles(id) on delete set null,
  is_main_recipient boolean not null default false,
  status public.assignment_status not null default 'ASSIGNEE',
  assigned_at timestamptz not null default now(),
  acknowledged_at timestamptz,
  acknowledged_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  rejection_reason text,
  notes text
);

create index if not exists idx_assignments_unit on public.assignments(unit_id);
create index if not exists idx_assignments_status on public.assignments(status);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role text,
  action text not null,
  resource_type text not null,
  resource_id text not null,
  details text,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);
create index if not exists idx_audit_logs_resource on public.audit_logs(resource_type, resource_id);

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_units_updated on public.organizational_units;
create trigger trg_units_updated
  before update on public.organizational_units
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_courier_types_updated on public.courier_types;
create trigger trg_courier_types_updated
  before update on public.courier_types
  for each row execute function public.set_updated_at();

drop trigger if exists trg_couriers_updated on public.couriers;
create trigger trg_couriers_updated
  before update on public.couriers
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Numérotation atomique
-- ---------------------------------------------------------------------------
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

  return p_year::text || '/' || lpad(v_next::text, v_pad, '0') || '/' || v_suffix;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permission effective (DENY > ALLOW direct > rôle)
-- ---------------------------------------------------------------------------
create or replace function public.has_permission(p_permission text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_direct public.permission_effect;
  v_role_ok boolean;
begin
  if v_uid is null then
    return false;
  end if;

  if not exists (select 1 from public.profiles pr where pr.id = v_uid and pr.active) then
    return false;
  end if;

  -- Super admin shortcut via role code
  if exists (
    select 1
    from public.user_roles ur
    join public.roles r on r.id = ur.role_id
    where ur.user_id = v_uid and r.code = 'SUPER_ADMIN' and r.active
  ) then
    return true;
  end if;

  select up.effect into v_direct
  from public.user_permissions up
  where up.user_id = v_uid
    and up.permission_code = p_permission
    and (up.valid_from is null or up.valid_from <= now())
    and (up.valid_to is null or up.valid_to >= now())
  order by case when up.effect = 'DENY' then 0 else 1 end
  limit 1;

  if v_direct = 'DENY' then
    return false;
  end if;
  if v_direct = 'ALLOW' then
    return true;
  end if;

  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    where ur.user_id = v_uid
      and rp.permission_code = p_permission
      and (ur.valid_from is null or ur.valid_from <= now())
      and (ur.valid_to is null or ur.valid_to >= now())
  ) into v_role_ok;

  return coalesce(v_role_ok, false);
end;
$$;

create or replace function public.is_active_profile()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active = true
  );
$$;
