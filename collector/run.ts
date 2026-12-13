import type { ExploreGame, ExploreSort, GameRow, SnapshotRow, TopGame } from "../shared/types";
import { gameSorts, iconMap, mergeSorts, rankedGames, toGameRow, toSnapshotRow } from "./parse";
import type { RobloxClient } from "./roblox";

export const DEFAULT_SORTS = ["top-playing-now", "top-trending", "up-and-coming"];

export interface CollectResult {
  capturedAt: string;
  games: GameRow[];
  snapshots: SnapshotRow[];
}

/**
 * Fetch the configured sorts, then game details/votes/icons for the union of games.
 * Pure orchestration over a client, so it can be tested with a fake client.
 */
export async function collect(
  client: Pick<RobloxClient, "getSortContent" | "getGames" | "getVotes" | "getIcons">,
  opts: { sorts?: string[]; limit?: number; now?: Date; log?: (m: string) => void } = {},
): Promise<CollectResult> {
  const log = opts.log ?? (() => {});
  const sortIds = opts.sorts ?? DEFAULT_SORTS;
  const capturedAt = (opts.now ?? new Date()).toISOString();

  const fetched: ExploreSort[] = [];
  for (const id of sortIds) {
    const s = await client.getSortContent(id);
    fetched.push(s);
    log(`sort ${id}: ${s.games?.length ?? 0} games`);
  }
  const usable = gameSorts(fetched).map((s) => ({ sortId: s.sortId, games: rankedGames(s) }));
  let cands = mergeSorts(usable);
  if (opts.limit && opts.limit > 0) cands = cands.slice(0, opts.limit);
  const ids = cands.map((c) => c.universeId);
  log(`${ids.length} unique games`);

  const explore = new Map<number, ExploreGame>();
  for (const s of fetched) for (const g of s.games ?? []) explore.set(g.universeId, g);

  const [details, votes, icons] = [await client.getGames(ids), await client.getVotes(ids), await client.getIcons(ids)];
  const votesById = new Map(votes.map((v) => [v.id, v]));
  const candById = new Map(cands.map((c) => [c.universeId, c]));
  const iconById = iconMap(icons);

  const games: GameRow[] = [];
  const snapshots: SnapshotRow[] = [];
  // order by rank so output is stable and readable
  for (const d of [...details].sort((a, b) => (candById.get(a.id)?.rank ?? 1e9) - (candById.get(b.id)?.rank ?? 1e9))) {
    games.push(toGameRow(d, iconById.get(d.id) ?? null));
    snapshots.push(toSnapshotRow(d, votesById.get(d.id), candById.get(d.id), capturedAt, explore.get(d.id)));
  }
  return { capturedAt, games, snapshots };
}

/** Join games + snapshots into the demo/fixture shape. */
export function toTopGames(r: CollectResult): TopGame[] {
  const byId = new Map(r.games.map((g) => [g.universe_id, g]));
  return r.snapshots.map((s) => {
    const g = byId.get(s.universe_id)!;
    return {
      universe_id: s.universe_id,
      name: g.name,
      creator_name: g.creator_name,
      genre: g.genre,
      icon_url: g.icon_url,
      playing: s.playing,
      visits: s.visits,
      favorites: s.favorites,
      up_votes: s.up_votes,
      down_votes: s.down_votes,
      rank: s.rank,
      captured_at: s.captured_at,
      ccu_delta_24h: null,
    };
  });
}
