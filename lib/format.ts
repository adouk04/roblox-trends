import { likePct } from "../shared/metrics";
import type { TopGame } from "../shared/types";

export const gameLikePct = (g: Pick<TopGame, "up_votes" | "down_votes">) => likePct(g.up_votes, g.down_votes);

export function fmtPct(n: number | null): string {
  return n == null ? "-" : `${n.toFixed(1)}%`;
}

/** Signed delta with an arrow so direction never relies on colour alone. */
export function fmtDelta(n: number | null): string {
  if (n == null) return "-";
  if (n === 0) return "0";
  const body = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(Math.abs(n));
  return `${n > 0 ? "▲ +" : "▼ -"}${body}`;
}

export const fmtInt = (n: number | null | undefined) => (n == null ? "-" : new Intl.NumberFormat("en-US").format(n));
