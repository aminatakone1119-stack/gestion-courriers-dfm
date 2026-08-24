create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'system', accent_color text not null default 'violet',
  density text not null default 'comfortable', font_size text not null default 'normal',
  language text not null default 'fr', date_format text not null default 'DD/MM/YYYY',
  courier_view text not null default 'table', notification_preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.user_preferences enable row level security;
drop policy if exists user_preferences_own on public.user_preferences;
create policy user_preferences_own on public.user_preferences for all
using (user_id = auth.uid()) with check (user_id = auth.uid());
