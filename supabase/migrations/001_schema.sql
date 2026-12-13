-- roblox-trends schema. Targets Postgres 15+ (Supabase). Run once per project.
-- Writes happen only through the service role key (used by the collector), which bypasses RLS.
-- anon/authenticated get SELECT only.

create table if not exists public.games (
  universe_id        bigint primary key,
  root_place_id      bigint,
  name               text not null,
  creator_id         bigint,
  creator_name       text,
  creator_type       text,
  genre              text,
  icon_url           text,
  created_at_roblox  timestamptz,
  updated_at_roblox  timestamptz,
  first_seen_at      timestamptz not null default now(),
  last_seen_at       timestamptz not null default now()
);

create table if not exists public.snapshots (
  id           bigserial primary key,
  universe_id  bigint not null references public.games (universe_id) on delete cascade,
  captured_at  timestamptz not null default now(),
  playing      int    not null check (playing >= 0),
  visits       bigint not null check (visits >= 0),
  favorites    bigint not null check (favorites >= 0),
  up_votes     bigint not null check (up_votes >= 0),
  down_votes   bigint not null check (down_votes >= 0),
  rank         int,
  sort_id      text
);

create index if not exists snapshots_universe_captured_idx on public.snapshots (universe_id, captured_at desc);
create index if not exists snapshots_captured_idx          on public.snapshots (captured_at);

-- Latest snapshot per game.
create or replace view public.latest_snapshots as
select distinct on (universe_id) *
from public.snapshots
order by universe_id, captured_at desc;

-- CCU now vs the snapshot closest to 24h earlier (must fall within +/- 3h of the target, else null).
create or replace view public.ccu_change_24h as
select
  l.universe_id,
  l.captured_at                      as captured_at,
  l.playing                          as playing_now,
  p.playing                          as playing_24h_ago,
  l.playing - p.playing              as delta,
  case when p.playing > 0 then round(((l.playing - p.playing)::numeric / p.playing) * 100, 2) end as delta_pct
from public.latest_snapshots l
left join lateral (
  select s.playing
  from public.snapshots s
  where s.universe_id = l.universe_id
    and s.captured_at between l.captured_at - interval '27 hours' and l.captured_at - interval '21 hours'
  order by abs(extract(epoch from (s.captured_at - (l.captured_at - interval '24 hours'))))
  limit 1
) p on true;

-- What the home page reads: current chart (games seen in the most recent collection run) + derived metrics.
create or replace view public.top_games as
select
  g.universe_id, g.name, g.creator_name, g.genre, g.icon_url,
  l.playing, l.visits, l.favorites, l.up_votes, l.down_votes, l.rank, l.captured_at,
  c.delta as ccu_delta_24h
from public.latest_snapshots l
join public.games g using (universe_id)
left join public.ccu_change_24h c using (universe_id)
where l.captured_at >= (select max(captured_at) from public.snapshots) - interval '1 hour';

-- On Postgres 15+ (Supabase) make views run with the caller's rights so RLS on the base tables applies.
-- (Skipped on older servers, which lack the option; the data is public-read anyway.)
do $$
begin
  if current_setting('server_version_num')::int >= 150000 then
    alter view public.latest_snapshots set (security_invoker = on);
    alter view public.ccu_change_24h   set (security_invoker = on);
    alter view public.top_games        set (security_invoker = on);
  end if;
end $$;

-- Retention: keep everything for `downsample_after_days`, then keep one snapshot per game per hour,
-- and delete everything older than `retain_days`. Returns rows deleted. Service role / owner only.
create or replace function public.prune_snapshots(retain_days int default 90, downsample_after_days int default 7)
returns bigint
language plpgsql
as $$
declare
  n_old bigint;
  n_down bigint;
begin
  if retain_days < 1 or downsample_after_days < 0 or downsample_after_days > retain_days then
    raise exception 'invalid retention arguments';
  end if;

  delete from public.snapshots where captured_at < now() - make_interval(days => retain_days);
  get diagnostics n_old = row_count;

  delete from public.snapshots s
  where s.captured_at < now() - make_interval(days => downsample_after_days)
    and s.id not in (
      select min(id) from public.snapshots
      where captured_at < now() - make_interval(days => downsample_after_days)
      group by universe_id, date_trunc('hour', captured_at)
    );
  get diagnostics n_down = row_count;

  return n_old + n_down;
end;
$$;

-- Row level security: public read, no public writes.
alter table public.games     enable row level security;
alter table public.snapshots enable row level security;

drop policy if exists games_read     on public.games;
drop policy if exists snapshots_read on public.snapshots;
create policy games_read     on public.games     for select to anon, authenticated using (true);
create policy snapshots_read on public.snapshots for select to anon, authenticated using (true);

revoke all on public.games, public.snapshots from anon, authenticated;
revoke all on public.latest_snapshots, public.ccu_change_24h, public.top_games from anon, authenticated;
grant select on public.games, public.snapshots, public.latest_snapshots, public.ccu_change_24h, public.top_games to anon, authenticated;

revoke execute on function public.prune_snapshots(int, int) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.prune_snapshots(int, int) to service_role;
  end if;
end $$;
