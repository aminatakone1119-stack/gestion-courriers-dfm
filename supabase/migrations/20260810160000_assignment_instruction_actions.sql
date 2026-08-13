create table if not exists public.assignment_instruction_actions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  instruction_code text not null references public.instruction_definitions(code) on delete restrict,
  action_label text not null,
  requires_report boolean not null default false,
  status text not null default 'A_FAIRE' check (status in ('A_FAIRE', 'VU', 'EXECUTEE')),
  result text,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (assignment_id, instruction_code)
);

create index if not exists idx_assignment_instruction_actions_assignment
  on public.assignment_instruction_actions(assignment_id);

alter table public.assignment_instruction_actions enable row level security;

create policy assignment_instruction_actions_select on public.assignment_instruction_actions
  for select using (public.is_active_profile());

create policy assignment_instruction_actions_update on public.assignment_instruction_actions
  for update using (public.is_active_profile())
  with check (public.is_active_profile());

create policy assignment_instruction_actions_insert on public.assignment_instruction_actions
  for insert with check (public.is_active_profile());
