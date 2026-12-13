# AI collaboration log

TCSS 490 process log. Each entry says what was asked, what the AI (Claude) did, and what was actually verified by running it
versus assumed. Human review is still needed before relying on any of it.

## 2026-12-13 - Initial scaffold (Claude)
**Asked for:** a Rotrends-style site (live table, history snapshots, trend views) on Next.js 15, Supabase, a Node collector and a GitHub Action, with no revenue data.

**Done:** project scaffold, Supabase migration + SQL tests, collector with unit tests, four web pages with a demo fixture, docs, CI workflows, four logical git commits. Nothing was pushed; no GitHub repo or Supabase project was created.

**Verified by running:**
- Called the real Roblox endpoints (see `docs/ROBLOX_API.md`). Found that the pagination query param is `sortsPageToken`, and that `/v1/games` rejects batches larger than about 50 ids (the brief said 100; 100 returned HTTP 400). The collector uses 50 for that endpoint.
- `npm run collect:dry` against the real API: 208 unique games, 208 snapshots, rows printed. `npm run fixture` wrote `data/demo.json` from it.
- `npm run lint`, `npm test` (vitest), `npm run build` passed.
- SQL tests passed on a throwaway local Postgres 14 cluster (created in a temp dir and removed). Postgres 14 lacks `security_invoker` for views, so the migration applies it only on 15+; that branch was **not** exercised locally.
- `next start` smoke test: all four pages returned 200 in demo mode and 404 for an unknown game; the unconfigured empty state rendered without env vars.

**Not verified:** the migration on a real Supabase project; the supabase-js upsert/insert/rpc code path (needs a real DB; only `--dry-run` was run); the GitHub Actions workflows; the trend views with real history (demo has one snapshot); screen-reader behaviour and contrast (designed for them, not audited).

**Corrections made along the way:** a wrong expected column count and wrong expected row count in my own SQL test were fixed after the first runs failed; a bad external "Open on Roblox" link (universe id is not a place id) was removed.

**Human to-do:** create the Supabase project, run the migration, set GitHub secrets `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, set web env vars on the host, review the code.
