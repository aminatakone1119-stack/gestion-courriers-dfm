-- Phase 8 : notifications persistées + index recherche

create table if not exists public.app_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  message text not null,
  tone text not null default 'info',
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_app_notifications_user_created
  on public.app_notifications(user_id, created_at desc);

create index if not exists idx_app_notifications_user_unread
  on public.app_notifications(user_id)
  where read_at is null;

-- Indexes courriers pour recherche
create index if not exists idx_couriers_sender on public.couriers using gin (to_tsvector('simple', coalesce(sender, '')));
create index if not exists idx_couriers_subject on public.couriers using gin (to_tsvector('simple', subject));
create index if not exists idx_couriers_deadline on public.couriers(deadline) where deadline is not null;
create index if not exists idx_couriers_archived on public.couriers(archived_at) where archived_at is not null;

alter table public.app_notifications enable row level security;

drop policy if exists notifications_select on public.app_notifications;
create policy notifications_select on public.app_notifications
  for select using (user_id = auth.uid());

drop policy if exists notifications_insert on public.app_notifications;
create policy notifications_insert on public.app_notifications
  for insert with check (
    user_id = auth.uid()
    or public.has_permission('utilisateur.modifier')
    or public.has_permission('dashboard.organisation.lire')
  );

drop policy if exists notifications_update on public.app_notifications;
create policy notifications_update on public.app_notifications
  for update using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists notifications_delete on public.app_notifications;
create policy notifications_delete on public.app_notifications
  for delete using (user_id = auth.uid());
