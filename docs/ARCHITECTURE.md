# Architecture

## Components
- **collector/** (`tsx`): `roblox.ts` is a rate-limited client (1 req/sec, retry on network errors, 429 and 5xx with exponential backoff, honouring `Retry-After`).
  `parse.ts` is pure parsing (filter sponsored, rank, merge sorts, build rows). `run.ts` orchestrates a fake-able client. `index.ts` is the CLI (`--dry-run`, `--limit N`, `--sorts a,b`, `--write-fixture`, `--prune`).
- **shared/**: types and derived-metric functions used by both collector and web.
- **supabase/**: migration, SQL tests. Tables `games`, `snapshots`; views `latest_snapshots`, `ccu_change_24h`, `top_games`; function `prune_snapshots`.
- **app/**, **components/**, **lib/**: Next.js App Router pages; `lib/data.ts` is the only data access layer (Supabase anon client or the demo fixture).
- **.github/workflows/**: `collect.yml` (cron) and `ci.yml`.

## Data flow
1. Each run fetches `get-sort-content` for `top-playing-now`, `top-trending`, `up-and-coming` (about 290 entries, 208 unique games in the first dry run).
2. Sponsored entries are dropped. Rank comes from the first sort containing the game (sorts listed in priority order).
3. Details (`/v1/games`, batches of 50), votes and icons (batches of 100) are fetched for the union.
4. `games` rows are upserted (`first_seen_at` is kept; `last_seen_at` updated); one `snapshots` row per game is inserted with a shared `captured_at`.
5. The web app reads `top_games` (games in the latest run, with 24h delta) and `snapshots` for charts.

## Decisions and trade-offs
- **Snapshots, not events.** A row per game per run (about 208 rows / 15 min, about 20k per day). `prune_snapshots` keeps hourly samples after 7 days and deletes after 90 days to stay inside a free-tier database.
- **Security.** RLS is on for both tables with SELECT-only policies for `anon`/`authenticated`; writes need the service role, which only the collector (GitHub Action secret) uses. The web app reads only `NEXT_PUBLIC_*` variables. `prune_snapshots` is not executable by anon.
- **Views use `security_invoker`** on Postgres 15+ so RLS applies to callers; older servers skip that option (the data is public anyway).
- **Demo fixture.** `data/demo.json` is real dry-run output so the site can be demoed without a database. It is one snapshot, so no trends.
- **Next.js `revalidate = 60`** gives cheap caching; data only changes every 15 minutes.
- **Shared derived-metric code** is unit tested in one place.
