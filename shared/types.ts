/** Shapes shared by the collector and the web app. */

export interface ExploreGame {
  universeId: number;
  rootPlaceId: number;
  name: string;
  playerCount: number;
  totalUpVotes: number;
  totalDownVotes: number;
  isSponsored: boolean;
  genreL1?: string;
}

export interface ExploreSort {
  sortId: string;
  sortDisplayName?: string;
  contentType: string;
  games?: ExploreGame[];
}

export interface GameDetails {
  id: number;
  rootPlaceId: number;
  name: string;
  playing: number;
  visits: number;
  favoritedCount: number;
  genre?: string;
  genre_l1?: string;
  creator: { id: number; name: string; type: string; hasVerifiedBadge?: boolean };
  created: string;
  updated: string;
}

export interface VoteRow {
  id: number;
  upVotes: number;
  downVotes: number;
}

export interface IconRow {
  targetId: number;
  state: string;
  imageUrl: string | null;
}

/** Row for the `games` table. */
export interface GameRow {
  universe_id: number;
  root_place_id: number | null;
  name: string;
  creator_id: number | null;
  creator_name: string | null;
  creator_type: string | null;
  genre: string | null;
  icon_url: string | null;
  created_at_roblox: string | null;
  updated_at_roblox: string | null;
}

/** Row for the `snapshots` table. */
export interface SnapshotRow {
  universe_id: number;
  captured_at: string;
  playing: number;
  visits: number;
  favorites: number;
  up_votes: number;
  down_votes: number;
  rank: number | null;
  sort_id: string | null;
}

/** What the web app renders for the top-games table. */
export interface TopGame {
  universe_id: number;
  name: string;
  creator_name: string | null;
  genre: string | null;
  icon_url: string | null;
  playing: number;
  visits: number;
  favorites: number;
  up_votes: number;
  down_votes: number;
  rank: number | null;
  captured_at: string;
  /** CCU change vs ~24h ago; null when no older snapshot exists. */
  ccu_delta_24h: number | null;
}

export interface HistoryPoint {
  captured_at: string;
  playing: number;
  visits: number;
  up_votes: number;
  down_votes: number;
  rank: number | null;
}

export interface Fixture {
  generated_at: string;
  note: string;
  games: TopGame[];
  /** Synthetic-free: only the single real snapshot exists in the fixture. */
  history: Record<string, HistoryPoint[]>;
}
