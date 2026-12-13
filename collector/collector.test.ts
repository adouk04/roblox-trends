import { describe, expect, it, vi } from "vitest";
import sortFx from "./__fixtures__/sort.json";
import gamesFx from "./__fixtures__/games.json";
import votesFx from "./__fixtures__/votes.json";
import iconsFx from "./__fixtures__/icons.json";
import type { ExploreSort, GameDetails, IconRow, VoteRow } from "../shared/types";
import { chunk, gameSorts, iconMap, mergeSorts, rankedGames } from "./parse";
import { RobloxClient, backoffMs, isRetryable } from "./roblox";
import { collect } from "./run";

const sort = sortFx as unknown as ExploreSort;

describe("parse", () => {
  it("chunk splits into batches no larger than size", () => {
    const parts = chunk(Array.from({ length: 250 }, (_, i) => i), 100);
    expect(parts.map((p) => p.length)).toEqual([100, 100, 50]);
    expect(chunk([], 100)).toEqual([]);
  });

  it("rankedGames drops sponsored and duplicates and keeps ranks dense", () => {
    const r = rankedGames(sort);
    expect(r).toHaveLength(3);
    expect(r.map((x) => x.rank)).toEqual([1, 2, 3]);
    expect(r.some((x) => x.game.isSponsored)).toBe(false);
  });

  it("gameSorts skips Filters sorts and empty sorts", () => {
    const out = gameSorts([
      { sortId: "filters_v5", contentType: "Filters" },
      { sortId: "empty", contentType: "Games", games: [] },
      sort,
    ]);
    expect(out.map((s) => s.sortId)).toEqual([sort.sortId]);
  });

  it("mergeSorts: first sort wins for rank and sort_id", () => {
    const a = { sortId: "a", games: rankedGames(sort) };
    const b = { sortId: "b", games: [{ game: { ...sort.games![0], universeId: 999 }, rank: 1 }, ...rankedGames(sort)] };
    const m = mergeSorts([a, b]);
    expect(m).toHaveLength(4);
    expect(m.find((c) => c.universeId === sort.games![0].universeId)).toMatchObject({ rank: 1, sortId: "a" });
    expect(m.find((c) => c.universeId === 999)).toMatchObject({ sortId: "b" });
  });

  it("iconMap keeps only completed icons", () => {
    const m = iconMap([
      { targetId: 1, state: "Completed", imageUrl: "x" },
      { targetId: 2, state: "Pending", imageUrl: null },
    ] as IconRow[]);
    expect([...m.keys()]).toEqual([1]);
  });
});

describe("collect (fake client over real-shaped fixtures)", () => {
  const client = {
    getSortContent: vi.fn(async () => sort),
    getGames: vi.fn(async () => (gamesFx as unknown as { data: GameDetails[] }).data),
    getVotes: vi.fn(async () => (votesFx as unknown as { data: VoteRow[] }).data),
    getIcons: vi.fn(async () => (iconsFx as unknown as { data: IconRow[] }).data),
  };

  it("builds one game row and one snapshot per game, with ranks", async () => {
    const r = await collect(client, { sorts: ["top-playing-now"], now: new Date("2026-01-01T00:00:00Z") });
    expect(r.games).toHaveLength(3);
    expect(r.snapshots).toHaveLength(3);
    expect(r.snapshots.map((s) => s.rank)).toEqual([1, 2, 3]);
    expect(r.snapshots[0]).toMatchObject({ captured_at: "2026-01-01T00:00:00.000Z", sort_id: "top-playing-now" });
    expect(r.games.every((g) => g.icon_url?.startsWith("https://"))).toBe(true);
    // sponsored fake id must never be requested
    const requested = (client.getGames.mock.calls[0] as unknown as [number[]])[0];
    expect(requested).not.toContain(111);
  });

  it("respects --limit", async () => {
    const r = await collect(client, { sorts: ["x"], limit: 2 });
    expect(r.snapshots.length).toBeLessThanOrEqual(3);
    expect((client.getGames.mock.calls.at(-1) as unknown as [number[]])[0]).toHaveLength(2);
  });
});

describe("retry / backoff", () => {
  it("classifies retryable statuses", () => {
    expect([429, 500, 503].every(isRetryable)).toBe(true);
    expect([200, 400, 404].some(isRetryable)).toBe(false);
  });

  it("backoff grows exponentially, caps, and honours Retry-After", () => {
    expect(backoffMs(0, 1000)).toBe(1000);
    expect(backoffMs(3, 1000)).toBe(8000);
    expect(backoffMs(20, 1000)).toBe(60000);
    expect(backoffMs(0, 1000, "5")).toBe(5000);
  });

  it("retries a 429 then succeeds, and fails fast on 400", async () => {
    const calls: number[] = [];
    const statuses = [429, 500, 200];
    const fetchImpl = (async () => {
      const s = statuses[calls.length] ?? 200;
      calls.push(s);
      return new Response(JSON.stringify({ ok: true }), { status: s });
    }) as typeof fetch;
    const c = new RobloxClient({ fetchImpl, minIntervalMs: 0, baseBackoffMs: 1 });
    await expect(c.getJson("https://example.test/x")).resolves.toEqual({ ok: true });
    expect(calls).toEqual([429, 500, 200]);

    const bad = new RobloxClient({ fetchImpl: (async () => new Response("{}", { status: 400 })) as typeof fetch, minIntervalMs: 0, baseBackoffMs: 1 });
    await expect(bad.getJson("https://example.test/x")).rejects.toThrow("HTTP 400");
  });
});
