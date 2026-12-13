# Product plan

## Problem
Rotrends and Creator Exchange show Roblox game metrics, but we want a small open, documented version we can build and explain
for TCSS 490: collect public numbers on a schedule, store history, and present them accessibly.

## Users
Players and aspiring creators who want to see what is popular and what is rising.

## Pages
| Route | Content |
| --- | --- |
| `/` | Top games table: rank, icon, name, genre, players, 24h change, visits, like %. Sortable by players, visits, like %, genre (and rank). |
| `/trending` | Biggest CCU gainers and drops vs about 24h ago. Empty explanation until a day of history exists. |
| `/game/[universeId]` | Stats cards (players, change, rank, visits, visits/day, favorites, like %) and a 7-day CCU chart with a table fallback. |
| `/genres` | Per-genre game count, share of tracked players, average like %. |

Every page has loading-free server rendering, an "unconfigured" state, a "no data yet" state, and an error state.

## Metrics
like % = up / (up + down), null when no votes; CCU delta vs the snapshot nearest 24h earlier (within +/- 3h); rank change; visits
growth per day. **No revenue**, ever: Roblox does not publish it and estimates would be misleading.

## Non-functional
Accessible (semantic tables, aria-sort, skip link, visible focus, arrows alongside colour), colour-blind-safe palette (Okabe-Ito
blue/orange), light and dark via `prefers-color-scheme`, polite API use (1 req/sec, identifying User-Agent, backoff).

## Roadmap
1. Collector + schema + top table (done in scaffold).
2. Run the collector for a few days; verify trend views with real history.
3. Rank change column and per-sort views (trending, up-and-coming).
4. Search and creator pages.
5. Store daily rollups so retention can be longer.
6. Deploy (Vercel) and schedule pruning.

## Scope-cut order (if time runs short, cut from the bottom up)
1. Creator pages / search
2. Rank-change column
3. Genres page
4. Trending page (keep the 24h delta column on the table)
5. Game detail chart (keep stats cards)
6. Live Supabase (fall back to demo fixture)
The collector, schema and top table are the minimum.
