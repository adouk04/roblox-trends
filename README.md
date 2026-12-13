# Roblox Trends

A small Rotrends / Creator Exchange style site that shows Roblox's top games and their public metrics: live players, visits,
like ratio, genre, and how player counts change over time. Built as a TCSS 490 course project, with the process documented in
[`LOG.md`](LOG.md).

> Unofficial. Not affiliated with or endorsed by Roblox. It reads public, unauthenticated Roblox endpoints at about one request
> per second.

## Architecture

```
  GitHub Action (cron */15 + manual)
            |
            v
  collector/ (Node + tsx) --- GET --> Roblox public APIs
     |  fetch sorts, details, votes, icons    (explore-api, games, thumbnails)
     |  batch, retry/backoff, derive rows
     |  service role key (secret)
     v
  Supabase Postgres  (games, snapshots, views, RLS: public read only)
     ^
     |  anon key (public, read-only via RLS)
  Next.js 15 web app (App Router) --> browser
     pages: /  /trending  /genres  /game/[universeId]

  Demo mode: NEXT_PUBLIC_DEMO=1 reads data/demo.json instead of Supabase.
```

More detail: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/PLAN.md`](docs/PLAN.md), [`docs/ROBLOX_API.md`](docs/ROBLOX_API.md).

## Quick start (no database needed)

```bash
npm install
NEXT_PUBLIC_DEMO=1 npm run dev     # http://localhost:3000, uses data/demo.json
```

## Full setup

1. Create a Supabase project (a human step) and run `supabase/migrations/001_schema.sql` in the SQL editor.
2. Copy `.env.example` to `.env.local` and fill in the values (see below).
3. Try the collector without writing anything: `npm run collect:dry`.
4. Write real data: `npm run collect` (needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`).
5. `npm run dev`.
6. For scheduled collection, add the repo secrets `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; `.github/workflows/collect.yml` runs every 15 minutes.

### Environment variables

| Variable | Used by | Secret? | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | web | no | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web | no (public, RLS-limited) | Read-only access via RLS |
| `NEXT_PUBLIC_DEMO` | web | no | `1` renders from `data/demo.json` |
| `SUPABASE_URL` | collector | no | Same project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | collector | **yes** | Write access; GitHub secret only, never in the web app |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` | ESLint |
| `npm test` | Vitest (collector parsing, retry, metrics) |
| `npm run collect:dry` | Fetch from Roblox and print rows, write nothing |
| `npm run fixture` | Dry run that regenerates `data/demo.json` |
| `bash supabase/tests/run.sh` | SQL tests on a throwaway local Postgres (needs initdb/psql) |

## Limitations (honest list)

- **No revenue.** Roblox exposes no revenue data. Nothing here estimates it. Derived metrics only: like %, player change, rank change, visit growth.
- **History begins when the collector starts.** Trend views need about 24 hours of snapshots before they show anything. The demo fixture is a single real snapshot, so the demo has no trend data.
- **Only tracks games on the charts we sample** (top-playing-now, top-trending, up-and-coming), roughly 200 games, not all of Roblox.
- **Unofficial API use.** Endpoints are undocumented and can change or rate-limit us without notice.
- Rank and `sort_id` come from the first sort a game appears in (`top-playing-now` first).
- GitHub scheduled workflows can be delayed or skipped, so snapshot spacing is approximate.

## License

MIT, see [`LICENSE`](LICENSE).
