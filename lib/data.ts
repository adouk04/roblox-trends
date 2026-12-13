import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import demo from "../data/demo.json";
import type { Fixture, HistoryPoint, TopGame } from "../shared/types";

/** Demo mode renders from the committed fixture so the site works with no database. */
export const isDemo = process.env.NEXT_PUBLIC_DEMO === "1";

const fixture = demo as unknown as Fixture;

/** Anon (public) client. The service role key is never read by the web app. */
function client(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export interface Result<T> {
  data: T;
  /** "demo" | "live" | "unconfigured" | "error" */
  status: "demo" | "live" | "unconfigured" | "error";
  message?: string;
}

export async function getTopGames(): Promise<Result<TopGame[]>> {
  if (isDemo) return { data: fixture.games, status: "demo" };
  const db = client();
  if (!db) return { data: [], status: "unconfigured" };
  const { data, error } = await db.from("top_games").select("*").order("rank", { ascending: true, nullsFirst: false }).limit(300);
  if (error) return { data: [], status: "error", message: error.message };
  return { data: (data ?? []) as TopGame[], status: "live" };
}

export async function getGame(universeId: number): Promise<Result<{ game: TopGame | null; history: HistoryPoint[] }>> {
  if (isDemo) {
    const game = fixture.games.find((g) => g.universe_id === universeId) ?? null;
    return { data: { game, history: fixture.history[String(universeId)] ?? [] }, status: "demo" };
  }
  const db = client();
  if (!db) return { data: { game: null, history: [] }, status: "unconfigured" };
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [g, h] = await Promise.all([
    db.from("top_games").select("*").eq("universe_id", universeId).maybeSingle(),
    db
      .from("snapshots")
      .select("captured_at,playing,visits,up_votes,down_votes,rank")
      .eq("universe_id", universeId)
      .gte("captured_at", since)
      .order("captured_at", { ascending: true })
      .limit(2000),
  ]);
  if (g.error || h.error) return { data: { game: null, history: [] }, status: "error", message: (g.error ?? h.error)?.message };
  return { data: { game: (g.data as TopGame | null) ?? null, history: (h.data ?? []) as HistoryPoint[] }, status: "live" };
}
