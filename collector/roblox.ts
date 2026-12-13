import { randomUUID } from "node:crypto";
import type { ExploreSort, GameDetails, IconRow, VoteRow } from "../shared/types";
import { chunk } from "./parse";

/** Verified by calling the API: /v1/games rejects >50ish ids (50 ok, 55 -> HTTP 400 code 9); votes and icons accept 100. */
export const GAMES_BATCH = 50;
export const BATCH = 100;

export const USER_AGENT = "roblox-trends-student-project/0.1 (TCSS490 coursework)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface ClientOptions {
  /** Minimum gap between requests, ms (default 1000, about 1 req/sec). */
  minIntervalMs?: number;
  maxRetries?: number;
  baseBackoffMs?: number;
  fetchImpl?: typeof fetch;
}

/** Backoff delay: honours Retry-After (seconds) if given, else exponential with a cap. */
export function backoffMs(attempt: number, base: number, retryAfter?: string | null): number {
  const ra = retryAfter ? Number(retryAfter) : NaN;
  if (Number.isFinite(ra) && ra >= 0) return Math.min(ra * 1000, 60_000);
  return Math.min(base * 2 ** attempt, 60_000);
}

export function isRetryable(status: number): boolean {
  return status === 429 || status >= 500;
}

export class RobloxClient {
  private last = 0;
  private readonly sessionId = randomUUID();
  private readonly o: Required<Omit<ClientOptions, "fetchImpl">> & { fetchImpl: typeof fetch };

  constructor(opts: ClientOptions = {}) {
    this.o = {
      minIntervalMs: opts.minIntervalMs ?? 1000,
      maxRetries: opts.maxRetries ?? 4,
      baseBackoffMs: opts.baseBackoffMs ?? 1000,
      fetchImpl: opts.fetchImpl ?? fetch,
    };
  }

  async getJson<T>(url: string): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const wait = this.last + this.o.minIntervalMs - Date.now();
      if (wait > 0) await sleep(wait);
      this.last = Date.now();
      let res: Response | null = null;
      try {
        res = await this.o.fetchImpl(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
      } catch (err) {
        if (attempt >= this.o.maxRetries) throw err;
        await sleep(backoffMs(attempt, this.o.baseBackoffMs));
        continue;
      }
      if (res.ok) return (await res.json()) as T;
      if (isRetryable(res.status) && attempt < this.o.maxRetries) {
        await sleep(backoffMs(attempt, this.o.baseBackoffMs, res.headers.get("retry-after")));
        continue;
      }
      throw new Error(`HTTP ${res.status} for ${url.split("?")[0]}`);
    }
  }

  async getSortContent(sortId: string): Promise<ExploreSort> {
    const q = new URLSearchParams({ sessionId: this.sessionId, sortId, device: "computer", country: "all" });
    return this.getJson<ExploreSort>(`https://apis.roblox.com/explore-api/v1/get-sort-content?${q}`);
  }

  async getGames(ids: number[]): Promise<GameDetails[]> {
    const out: GameDetails[] = [];
    for (const part of chunk(ids, GAMES_BATCH)) {
      const r = await this.getJson<{ data: GameDetails[] }>(`https://games.roblox.com/v1/games?universeIds=${part.join(",")}`);
      out.push(...r.data);
    }
    return out;
  }

  async getVotes(ids: number[]): Promise<VoteRow[]> {
    const out: VoteRow[] = [];
    for (const part of chunk(ids, 100)) {
      const r = await this.getJson<{ data: VoteRow[] }>(`https://games.roblox.com/v1/games/votes?universeIds=${part.join(",")}`);
      out.push(...r.data);
    }
    return out;
  }

  async getIcons(ids: number[]): Promise<IconRow[]> {
    const out: IconRow[] = [];
    for (const part of chunk(ids, 100)) {
      const r = await this.getJson<{ data: IconRow[] }>(
        `https://thumbnails.roblox.com/v1/games/icons?universeIds=${part.join(",")}&size=150x150&format=Png&returnPolicy=PlaceHolder`,
      );
      out.push(...r.data);
    }
    return out;
  }
}
