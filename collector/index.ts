import { mkdirSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import type { Fixture } from "../shared/types";
import { RobloxClient } from "./roblox";
import { DEFAULT_SORTS, collect, toTopGames } from "./run";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const flag = (name: string) => process.argv.includes(`--${name}`);

async function main() {
  const dry = flag("dry-run");
  const sorts = arg("sorts")?.split(",") ?? DEFAULT_SORTS;
  const limit = arg("limit") ? Number(arg("limit")) : undefined;
  const log = (m: string) => console.error(`[collector] ${m}`);

  const result = await collect(new RobloxClient(), { sorts, limit, log });

  if (dry) {
    console.log(JSON.stringify({ capturedAt: result.capturedAt, games: result.games.slice(0, 3), snapshots: result.snapshots.slice(0, 3) }, null, 2));
    log(`dry run: would upsert ${result.games.length} games and insert ${result.snapshots.length} snapshots (showing first 3 of each)`);
    if (flag("write-fixture")) {
      const fixture: Fixture = {
        generated_at: result.capturedAt,
        note: "One real snapshot captured via `npm run fixture` (dry run). Not live data; history needs the collector.",
        games: toTopGames(result),
        history: {},
      };
      for (const t of fixture.games) {
        fixture.history[String(t.universe_id)] = [
          { captured_at: t.captured_at, playing: t.playing, visits: t.visits, up_votes: t.up_votes, down_votes: t.down_votes, rank: t.rank },
        ];
      }
      mkdirSync("data", { recursive: true });
      writeFileSync("data/demo.json", JSON.stringify(fixture) + "\n");
      log("wrote data/demo.json");
    }
    return;
  }

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (or use --dry-run)");
  const db = createClient(url, key, { auth: { persistSession: false } });

  const now = result.capturedAt;
  const g = await db.from("games").upsert(result.games.map((r) => ({ ...r, last_seen_at: now })), { onConflict: "universe_id" });
  if (g.error) throw new Error(`games upsert failed: ${g.error.message}`);
  const s = await db.from("snapshots").insert(result.snapshots);
  if (s.error) throw new Error(`snapshots insert failed: ${s.error.message}`);
  log(`wrote ${result.games.length} games, ${result.snapshots.length} snapshots`);

  if (flag("prune")) {
    const days = arg("retain-days") ? Number(arg("retain-days")) : 90;
    const p = await db.rpc("prune_snapshots", { retain_days: days, downsample_after_days: 7 });
    if (p.error) throw new Error(`prune failed: ${p.error.message}`);
    log(`pruned ${p.data} old snapshot rows (retain ${days}d, hourly after 7d)`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
