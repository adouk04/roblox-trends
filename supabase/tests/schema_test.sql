-- Plain-assertion SQL tests. Any failed assertion raises and aborts psql (use -v ON_ERROR_STOP=1).
-- Run after 00_setup.sql and 001_schema.sql on a THROWAWAY database only. See supabase/tests/run.sh.
begin;

create or replace function pg_temp.assert(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'ASSERTION FAILED: %', msg; end if; end $$;

-- fixtures
insert into games (universe_id, name) values (1, 'Alpha'), (2, 'Beta');
-- Alpha: 100 players ~24h ago, 150 now. Beta: only a recent snapshot.
insert into snapshots (universe_id, captured_at, playing, visits, favorites, up_votes, down_votes, rank, sort_id) values
  (1, now() - interval '24 hours 10 minutes', 100, 1000, 10, 90, 10, 2, 'top-playing-now'),
  (1, now() - interval '5 minutes',           150, 1500, 11, 95, 10, 1, 'top-playing-now'),
  (2, now() - interval '5 minutes',            80,  500,  5, 10,  0, 2, 'top-playing-now');

-- schema shape
select pg_temp.assert((select count(*) from information_schema.columns where table_name = 'games' and table_schema = 'public') = 12, 'games has 12 columns');
select pg_temp.assert((select count(*) from information_schema.columns where table_name = 'snapshots' and table_schema = 'public') = 10, 'snapshots has 10 columns');
select pg_temp.assert(exists (select 1 from pg_indexes where indexname = 'snapshots_universe_captured_idx'), 'composite index exists');
select pg_temp.assert(exists (select 1 from pg_indexes where indexname = 'snapshots_captured_idx'), 'captured_at index exists');

-- latest view
select pg_temp.assert((select count(*) from latest_snapshots) = 2, 'one latest row per game');
select pg_temp.assert((select playing from latest_snapshots where universe_id = 1) = 150, 'latest picks newest snapshot');

-- 24h change
select pg_temp.assert((select delta from ccu_change_24h where universe_id = 1) = 50, 'delta = 150-100');
select pg_temp.assert((select delta_pct from ccu_change_24h where universe_id = 1) = 50.00, 'delta_pct = 50');
select pg_temp.assert((select delta from ccu_change_24h where universe_id = 2) is null, 'no history -> null delta');
select pg_temp.assert((select count(*) from top_games) = 2, 'top_games shows both games');

-- check constraints
do $$ begin
  begin
    insert into snapshots (universe_id, playing, visits, favorites, up_votes, down_votes) values (1, -1, 0, 0, 0, 0);
    raise exception 'ASSERTION FAILED: negative playing accepted';
  exception when check_violation then null; end;
end $$;

-- RLS flags
select pg_temp.assert((select relrowsecurity from pg_class where oid = 'public.games'::regclass), 'RLS on games');
select pg_temp.assert((select relrowsecurity from pg_class where oid = 'public.snapshots'::regclass), 'RLS on snapshots');

-- anon can read but not write
set local role anon;
select pg_temp.assert((select count(*) from games) = 2, 'anon can read games');
select pg_temp.assert((select count(*) from top_games) = 2, 'anon can read top_games view');
do $$ begin
  begin insert into games (universe_id, name) values (99, 'evil'); raise exception 'ASSERTION FAILED: anon insert allowed';
  exception when insufficient_privilege then null; end;
  begin update games set name = 'x'; raise exception 'ASSERTION FAILED: anon update allowed';
  exception when insufficient_privilege then null; end;
  begin delete from snapshots; raise exception 'ASSERTION FAILED: anon delete allowed';
  exception when insufficient_privilege then null; end;
  begin perform prune_snapshots(); raise exception 'ASSERTION FAILED: anon can call prune_snapshots';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- retention: add old rows (3 in the same hour at 10 days old, 1 at 100 days old), then prune 90/7
insert into snapshots (universe_id, captured_at, playing, visits, favorites, up_votes, down_votes) values
  (2, date_trunc('hour', now() - interval '10 days') + interval '1 minute',  1, 1, 1, 1, 1),
  (2, date_trunc('hour', now() - interval '10 days') + interval '16 minutes', 2, 1, 1, 1, 1),
  (2, date_trunc('hour', now() - interval '10 days') + interval '31 minutes', 3, 1, 1, 1, 1),
  (2, now() - interval '100 days', 4, 1, 1, 1, 1);
select pg_temp.assert(prune_snapshots(90, 7) = 3, 'prune deleted 1 too-old + 2 downsampled rows');
select pg_temp.assert((select count(*) from snapshots where universe_id = 2 and captured_at < now() - interval '7 days') = 1, 'one hourly sample kept');
select pg_temp.assert((select count(*) from snapshots where captured_at > now() - interval '1 day') = 2, 'recent rows untouched');
select pg_temp.assert((select count(*) from snapshots where universe_id = 1) = 2, 'game 1 history untouched (24h old is inside the 7d window)');

rollback;
select 'ALL SQL TESTS PASSED' as result;
