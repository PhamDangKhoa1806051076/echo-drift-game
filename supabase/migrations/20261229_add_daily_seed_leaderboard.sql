-- Additive migration: track run mode ('standard' | 'daily') and daily seed
-- on public.runs, plus a dedicated security_invoker view for Daily Leaderboard.

alter table public.runs
  add column if not exists mode text not null default 'standard'
    check (mode in ('standard', 'daily'));

alter table public.runs
  add column if not exists seed integer;

create index if not exists runs_daily_seed_score_idx
  on public.runs (seed, score desc, time_sec desc)
  where mode = 'daily';

create or replace view public.daily_leaderboard
with (security_invoker = true) as
select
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
  r.seed,
  r.created_at
from public.runs r
where r.mode = 'daily' and r.seed is not null;

grant select on public.daily_leaderboard to anon, authenticated;
