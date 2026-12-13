/** Derived metrics. Pure functions so they are easy to test. Roblox exposes no revenue, so none is computed. */

/** up / (up + down) as a 0-100 percentage; null when there are no votes (avoids divide by zero). */
export function likePct(up: number, down: number): number | null {
  const total = up + down;
  if (!Number.isFinite(total) || total <= 0) return null;
  return (up / total) * 100;
}

/** Absolute change in concurrent players; null if no earlier value. */
export function ccuDelta(current: number, previous: number | null | undefined): number | null {
  if (previous == null) return null;
  return current - previous;
}

/** Percent change; null if no earlier value or earlier value is zero. */
export function ccuDeltaPct(current: number, previous: number | null | undefined): number | null {
  if (previous == null || previous <= 0) return null;
  return ((current - previous) / previous) * 100;
}

/** Positive = moved up the chart (rank 5 -> rank 2 is +3). Null if either rank is unknown. */
export function rankChange(previousRank: number | null | undefined, currentRank: number | null | undefined): number | null {
  if (previousRank == null || currentRank == null) return null;
  return previousRank - currentRank;
}

/** Visits gained per day between two samples. Null if the interval is not positive or counters went backwards. */
export function visitsGrowthPerDay(
  prev: { visits: number; at: string | Date },
  curr: { visits: number; at: string | Date },
): number | null {
  const ms = new Date(curr.at).getTime() - new Date(prev.at).getTime();
  if (!(ms > 0)) return null;
  const diff = curr.visits - prev.visits;
  if (diff < 0) return null;
  return diff / (ms / 86_400_000);
}

/** Compact number, e.g. 1234567 -> "1.2M". */
export function compact(n: number | null | undefined): string {
  if (n == null) return "-";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
