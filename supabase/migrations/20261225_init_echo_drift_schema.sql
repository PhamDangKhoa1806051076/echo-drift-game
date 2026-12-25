-- ECHO DRIFT — Ashen Ruins: Cloud Save & Global Leaderboard Schema
-- Applied to Supabase project `echo-drift-game`

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Lữ Khách'
    check (char_length(trim(display_name)) between 1 and 24),
  high_score integer not null default 0 check (high_score >= 0),
  best_time real not null default 0 check (best_time >= 0),
  wins integer not null default 0 check (wins >= 0),
  total_runs integer not null default 0 check (total_runs >= 0),
  soul_shards integer not null default 0 check (soul_shards >= 0),
  selected_class text not null default 'ranger'
    check (selected_class in ('ranger', 'duelist', 'warden', 'pyro', 'frost', 'void')),
  unlocked_classes text[] not null default array['ranger', 'duelist', 'warden', 'pyro'],
  selected_map text not null default 'ruins'
    check (selected_map in ('ruins', 'crypt', 'forge')),
  cleared_maps text[] not null default array[]::text[],
  meta_levels jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.runs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  id bigint not null check (id > 0),
  player_name text not null default 'Lữ Khách'
    check (char_length(trim(player_name)) between 1 and 24),
  hero_id text not null
    check (hero_id in ('ranger', 'duelist', 'warden', 'pyro', 'frost', 'void')),
  map_id text not null
    check (map_id in ('ruins', 'crypt', 'forge')),
  won boolean not null default false,
  score integer not null default 0 check (score >= 0 and score <= 50000000),
  time_sec real not null default 0 check (time_sec >= 0 and time_sec <= 86400),
  kills integer not null default 0 check (kills >= 0 and kills <= 1000000),
  level integer not null default 1 check (level >= 1 and level <= 999),
  upgrades jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index if not exists runs_map_score_idx
  on public.runs (map_id, score desc, time_sec desc);

create index if not exists runs_hero_score_idx
  on public.runs (hero_id, score desc, time_sec desc);

create index if not exists runs_user_recent_idx
  on public.runs (user_id, id desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.sync_run_player_name()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_name text;
begin
  select p.display_name into v_name
  from public.profiles p
  where p.id = new.user_id;
  if v_name is not null then
    new.player_name := v_name;
  end if;
  return new;
end;
$$;

drop trigger if exists runs_sync_player_name on public.runs;
create trigger runs_sync_player_name
  before insert or update on public.runs
  for each row execute function public.sync_run_player_name();

create or replace view public.leaderboard
with (security_invoker = true) as
select distinct on (r.user_id, r.map_id, r.hero_id)
  r.user_id,
  r.id as run_id,
  r.player_name,
  r.hero_id,
  r.map_id,
  r.won,
  r.score,
  r.time_sec,
  r.kills,
  r.level,
  r.created_at
from public.runs r
order by r.user_id, r.map_id, r.hero_id, r.score desc, r.time_sec desc, r.created_at asc;

alter table public.profiles enable row level security;
alter table public.runs enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.runs to anon, authenticated;
grant insert, update on public.runs to authenticated;
grant select on public.leaderboard to anon, authenticated;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "runs_select_public" on public.runs;
create policy "runs_select_public"
  on public.runs for select
  to anon, authenticated
  using (true);

drop policy if exists "runs_insert_own" on public.runs;
create policy "runs_insert_own"
  on public.runs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "runs_update_own" on public.runs;
create policy "runs_update_own"
  on public.runs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
