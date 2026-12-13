import type {
  ExploreGame, ExploreSort, GameDetails, GameRow, IconRow, SnapshotRow, VoteRow,
} from "../shared/types";

/** Split into chunks of at most `size` (Roblox batch endpoints accept <= 100 ids). */
export function chunk<T>(items: T[], size = 100): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Games of a sort in rank order (1-based), sponsored entries removed, duplicates dropped. */
export function rankedGames(sort: Pick<ExploreSort, "games">): { game: ExploreGame; rank: number }[] {
  const seen = new Set<number>();
  const out: { game: ExploreGame; rank: number }[] = [];
  for (const game of sort.games ?? []) {
    if (game.isSponsored || seen.has(game.universeId)) continue;
    seen.add(game.universeId);
    out.push({ game, rank: out.length + 1 });
  }
  return out;
}

/** Only sorts that carry games (skips the "Filters" pseudo-sort). */
export function gameSorts(sorts: ExploreSort[]): ExploreSort[] {
  return sorts.filter((s) => s.contentType === "Games" && (s.games?.length ?? 0) > 0);
}

export interface Candidate {
  universeId: number;
  rank: number;
  sortId: string;
}

/**
 * Merge several sorts into one candidate per universe. The first sort listed wins,
 * so put the sort you want ranks from (top-playing-now) first.
 */
export function mergeSorts(sorts: { sortId: string; games: { game: ExploreGame; rank: number }[] }[]): Candidate[] {
  const byId = new Map<number, Candidate>();
  for (const s of sorts) {
    for (const { game, rank } of s.games) {
      if (!byId.has(game.universeId)) byId.set(game.universeId, { universeId: game.universeId, rank, sortId: s.sortId });
    }
  }
  return [...byId.values()];
}

export function toGameRow(d: GameDetails, iconUrl: string | null): GameRow {
  return {
    universe_id: d.id,
    root_place_id: d.rootPlaceId ?? null,
    name: d.name,
    creator_id: d.creator?.id ?? null,
    creator_name: d.creator?.name ?? null,
    creator_type: d.creator?.type ?? null,
    genre: d.genre_l1 || d.genre || null,
    icon_url: iconUrl,
    created_at_roblox: d.created ?? null,
    updated_at_roblox: d.updated ?? null,
  };
}

/** Build a snapshot row. Votes from /games/votes win; explore-api votes are the fallback. */
export function toSnapshotRow(
  d: GameDetails,
  votes: VoteRow | undefined,
  cand: Candidate | undefined,
  capturedAt: string,
  fallback?: ExploreGame,
): SnapshotRow {
  return {
    universe_id: d.id,
    captured_at: capturedAt,
    playing: d.playing ?? fallback?.playerCount ?? 0,
    visits: d.visits ?? 0,
    favorites: d.favoritedCount ?? 0,
    up_votes: votes?.upVotes ?? fallback?.totalUpVotes ?? 0,
    down_votes: votes?.downVotes ?? fallback?.totalDownVotes ?? 0,
    rank: cand?.rank ?? null,
    sort_id: cand?.sortId ?? null,
  };
}

export function iconMap(rows: IconRow[]): Map<number, string> {
  const m = new Map<number, string>();
  for (const r of rows) if (r.state === "Completed" && r.imageUrl) m.set(r.targetId, r.imageUrl);
  return m;
}
