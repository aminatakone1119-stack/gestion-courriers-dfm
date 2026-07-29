-- Phase 6-lite : workflows versionnés, étapes, transitions, instances
-- Idempotent (IF NOT EXISTS / ON CONFLICT)

do $$ begin
  create type public.workflow_status as enum ('DRAFT', 'PUBLISHED', 'ARCHIVED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.workflow_step_type as enum (
    'REGISTRATION', 'REVIEW', 'DECISION', 'SIGNATURE', 'ASSIGNMENT',
    'ACKNOWLEDGEMENT', 'TASK', 'DOCUMENT_GENERATION', 'VALIDATION',
    'DISPATCH', 'WAIT', 'NOTIFICATION', 'CLOSURE', 'ARCHIVE'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.workflow_instance_state as enum ('ACTIVE', 'COMPLETED', 'ERROR', 'CANCELLED');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Templates
-- ---------------------------------------------------------------------------
create table if not exists public.workflow_templates (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  name text not null,
  description text,
  version integer not null default 1,
  status public.workflow_status not null default 'DRAFT',
  direction public.courier_direction default 'ENTRANT',
  published_at timestamptz,
  published_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (code, version)
);

create index if not exists idx_workflow_templates_code on public.workflow_templates(code);
create index if not exists idx_workflow_templates_status on public.workflow_templates(status);

-- ---------------------------------------------------------------------------
-- Steps
-- ---------------------------------------------------------------------------
create table if not exists public.workflow_steps (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.workflow_templates(id) on delete cascade,
  code text not null,
  label text not null,
  step_type public.workflow_step_type not null,
  role_hint text,
  sort_order integer not null default 0,
  maps_to_status text,
  is_initial boolean not null default false,
  is_terminal boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  unique (template_id, code)
);

create index if not exists idx_workflow_steps_template on public.workflow_steps(template_id);

-- ---------------------------------------------------------------------------
-- Transitions
-- ---------------------------------------------------------------------------
create table if not exists public.workflow_transitions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.workflow_templates(id) on delete cascade,
  from_step_id uuid not null references public.workflow_steps(id) on delete cascade,
  to_step_id uuid not null references public.workflow_steps(id) on delete cascade,
  action_code text not null,
  label text not null,
  required_permission text,
  requires_reason boolean not null default false,
  side_effects jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  unique (template_id, from_step_id, action_code)
);

create index if not exists idx_workflow_transitions_template on public.workflow_transitions(template_id);
create index if not exists idx_workflow_transitions_from on public.workflow_transitions(from_step_id);

-- ---------------------------------------------------------------------------
-- Instances (une par courrier)
-- ---------------------------------------------------------------------------
create table if not exists public.workflow_instances (
  id uuid primary key default gen_random_uuid(),
  courier_id uuid not null unique references public.couriers(id) on delete cascade,
  template_id uuid not null references public.workflow_templates(id) on delete restrict,
  template_version integer not null,
  current_step_id uuid not null references public.workflow_steps(id) on delete restrict,
  state public.workflow_instance_state not null default 'ACTIVE',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now()
);

create index if not exists idx_workflow_instances_step on public.workflow_instances(current_step_id);

-- ---------------------------------------------------------------------------
-- Lien types + colonnes courrier
-- ---------------------------------------------------------------------------
alter table public.courier_types
  add column if not exists default_workflow_id uuid references public.workflow_templates(id) on delete set null;

alter table public.couriers
  add column if not exists workflow_template_id uuid references public.workflow_templates(id) on delete set null;

alter table public.couriers
  add column if not exists workflow_version integer;

alter table public.couriers
  add column if not exists current_workflow_step_id uuid references public.workflow_steps(id) on delete set null;

-- ---------------------------------------------------------------------------
-- Permissions workflow granulaires
-- ---------------------------------------------------------------------------
insert into public.permissions (code, domain, action, description) values
  ('workflow.lire', 'workflow', 'lire', 'Consulter les workflows'),
  ('workflow.creer', 'workflow', 'creer', 'Créer / modifier brouillon workflow'),
  ('workflow.publier', 'workflow', 'publier', 'Publier une version de workflow'),
  ('workflow.archiver', 'workflow', 'archiver', 'Archiver un workflow')
on conflict (code) do update set description = excluded.description;

insert into public.role_permissions (role_id, permission_code, default_scope)
select 'role-super-admin', p.code, 'ORGANIZATION'
from (values
  ('workflow.lire'), ('workflow.creer'), ('workflow.publier'), ('workflow.archiver'), ('workflow.gerer')
) as p(code)
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.workflow_templates enable row level security;
alter table public.workflow_steps enable row level security;
alter table public.workflow_transitions enable row level security;
alter table public.workflow_instances enable row level security;

drop policy if exists workflow_templates_select on public.workflow_templates;
create policy workflow_templates_select on public.workflow_templates
  for select using (
    public.is_active_profile()
    and (
      status = 'PUBLISHED'
      or public.has_permission('workflow.lire')
      or public.has_permission('workflow.gerer')
      or public.has_permission('workflow.creer')
    )
  );

drop policy if exists workflow_templates_write on public.workflow_templates;
create policy workflow_templates_write on public.workflow_templates
  for all using (
    public.has_permission('workflow.creer')
    or public.has_permission('workflow.gerer')
    or public.has_permission('workflow.publier')
    or public.has_permission('workflow.archiver')
  )
  with check (
    public.has_permission('workflow.creer')
    or public.has_permission('workflow.gerer')
    or public.has_permission('workflow.publier')
    or public.has_permission('workflow.archiver')
  );

drop policy if exists workflow_steps_select on public.workflow_steps;
create policy workflow_steps_select on public.workflow_steps
  for select using (public.is_active_profile());

drop policy if exists workflow_steps_write on public.workflow_steps;
create policy workflow_steps_write on public.workflow_steps
  for all using (
    public.has_permission('workflow.creer') or public.has_permission('workflow.gerer')
  )
  with check (
    public.has_permission('workflow.creer') or public.has_permission('workflow.gerer')
  );

drop policy if exists workflow_transitions_select on public.workflow_transitions;
create policy workflow_transitions_select on public.workflow_transitions
  for select using (public.is_active_profile());

drop policy if exists workflow_transitions_write on public.workflow_transitions;
create policy workflow_transitions_write on public.workflow_transitions
  for all using (
    public.has_permission('workflow.creer') or public.has_permission('workflow.gerer')
  )
  with check (
    public.has_permission('workflow.creer') or public.has_permission('workflow.gerer')
  );

drop policy if exists workflow_instances_select on public.workflow_instances;
create policy workflow_instances_select on public.workflow_instances
  for select using (public.is_active_profile());

drop policy if exists workflow_instances_write on public.workflow_instances;
create policy workflow_instances_write on public.workflow_instances
  for all using (public.is_active_profile())
  with check (public.is_active_profile());

drop trigger if exists trg_workflow_templates_updated on public.workflow_templates;
create trigger trg_workflow_templates_updated
  before update on public.workflow_templates
  for each row execute function public.set_updated_at();

drop trigger if exists trg_workflow_instances_updated on public.workflow_instances;
create trigger trg_workflow_instances_updated
  before update on public.workflow_instances
  for each row execute function public.set_updated_at();
