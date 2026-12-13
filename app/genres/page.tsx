import { Status } from "../../components/Status";
import { compact, likePct } from "../../shared/metrics";
import { getTopGames } from "../../lib/data";
import { fmtPct } from "../../lib/format";

export const revalidate = 60;

export default async function Genres() {
  const r = await getTopGames();
  const by = new Map<string, { games: number; players: number; up: number; down: number }>();
  for (const g of r.data) {
    const k = g.genre ?? "Unknown";
    const e = by.get(k) ?? { games: 0, players: 0, up: 0, down: 0 };
    e.games++; e.players += g.playing; e.up += g.up_votes; e.down += g.down_votes;
    by.set(k, e);
  }
  const rows = [...by.entries()].map(([genre, e]) => ({ genre, ...e })).sort((a, b) => b.players - a.players);
  const total = rows.reduce((s, x) => s + x.players, 0) || 1;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Genres</h1>
      <p className="text-muted">Share of concurrent players across the tracked games (not all of Roblox).</p>
      <Status result={r} hasRows={rows.length > 0} />
      {rows.length > 0 && (
        <div className="overflow-x-auto rounded border border-line bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Genre breakdown by concurrent players</caption>
            <thead className="border-b border-line text-left">
              <tr><th scope="col" className="p-2">Genre</th><th scope="col" className="p-2 text-right">Games</th><th scope="col" className="p-2 text-right">Players</th><th scope="col" className="p-2">Share</th><th scope="col" className="p-2 text-right">Avg like %</th></tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.genre} className="border-b border-line last:border-0">
                  <th scope="row" className="p-2 text-left font-medium">{x.genre}</th>
                  <td className="p-2 text-right tabular-nums">{x.games}</td>
                  <td className="p-2 text-right tabular-nums">{compact(x.players)}</td>
                  <td className="p-2 min-w-40">
                    <div className="flex items-center gap-2">
                      <div className="h-3 flex-1 rounded bg-line" aria-hidden><div className="h-3 rounded bg-accent" style={{ width: `${(x.players / total) * 100}%` }} /></div>
                      <span className="w-12 text-right tabular-nums">{((x.players / total) * 100).toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="p-2 text-right tabular-nums">{fmtPct(likePct(x.up, x.down))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
