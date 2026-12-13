import Link from "next/link";
import { Status } from "../../components/Status";
import { GameName } from "../../components/GameName";
import { fmtDelta } from "../../lib/format";
import { getTopGames } from "../../lib/data";
import type { TopGame } from "../../shared/types";

export const revalidate = 60;

function List({ title, games }: { title: string; games: TopGame[] }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-lg font-semibold">{title}</h2>
      <ol className="divide-y divide-line rounded border border-line bg-surface">
        {games.map((g) => (
          <li key={g.universe_id} className="flex items-center justify-between gap-3 p-2">
            <GameName g={g} />
            <span className={`tabular-nums ${(g.ccu_delta_24h ?? 0) >= 0 ? "text-up" : "text-down"}`}>{fmtDelta(g.ccu_delta_24h)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default async function Trending() {
  const r = await getTopGames();
  const withDelta = r.data.filter((g) => g.ccu_delta_24h != null);
  const gainers = [...withDelta].sort((a, b) => b.ccu_delta_24h! - a.ccu_delta_24h!).slice(0, 15);
  const losers = [...withDelta].sort((a, b) => a.ccu_delta_24h! - b.ccu_delta_24h!).slice(0, 15);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Trending: player change vs 24h ago</h1>
      <Status result={r} hasRows={r.data.length > 0} />
      {r.data.length > 0 && withDelta.length === 0 && (
        <p className="rounded border border-line bg-surface p-4">
          No 24-hour comparisons yet. This view needs a snapshot from roughly 24 hours ago (+/- 3h), so it fills in after the
          collector has run for a day. See the <Link href="/" className="underline">top games table</Link> for current numbers.
        </p>
      )}
      {withDelta.length > 0 && (
        <div className="grid gap-6 md:grid-cols-2">
          <List title="Biggest gainers" games={gainers} />
          <List title="Biggest drops" games={losers} />
        </div>
      )}
    </div>
  );
}
