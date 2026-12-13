import Link from "next/link";
import { notFound } from "next/navigation";
import { CcuChart } from "../../../components/CcuChart";
import { GameName } from "../../../components/GameName";
import { Status } from "../../../components/Status";
import { getGame } from "../../../lib/data";
import { fmtDelta, fmtInt, fmtPct, gameLikePct } from "../../../lib/format";
import { visitsGrowthPerDay } from "../../../shared/metrics";

export const revalidate = 60;

export default async function GamePage({ params }: { params: Promise<{ universeId: string }> }) {
  const { universeId } = await params;
  if (!/^\d+$/.test(universeId)) notFound();
  const r = await getGame(Number(universeId));
  const { game, history } = r.data;

  if (r.status === "live" && !game) notFound();
  if (r.status === "demo" && !game) notFound();
  if (!game) return <div className="space-y-4"><h1 className="text-2xl font-bold">Game</h1><Status result={r} hasRows={false} /></div>;

  const first = history[0], last = history[history.length - 1];
  const growth = first && last && first !== last ? visitsGrowthPerDay({ visits: first.visits, at: first.captured_at }, { visits: last.visits, at: last.captured_at }) : null;
  const stats: [string, string][] = [
    ["Players now", fmtInt(game.playing)],
    ["Change vs 24h", fmtDelta(game.ccu_delta_24h)],
    ["Rank", game.rank == null ? "-" : `#${game.rank}`],
    ["Visits", fmtInt(game.visits)],
    ["Visits per day (window)", growth == null ? "-" : fmtInt(Math.round(growth))],
    ["Favorites", fmtInt(game.favorites)],
    ["Like %", fmtPct(gameLikePct(game))],
    ["Genre", game.genre ?? "-"],
  ];
  return (
    <div className="space-y-6">
      <p><Link href="/" className="text-sm underline">&larr; All games</Link></p>
      <h1 className="sr-only">{game.name}</h1>
      <div className="text-xl"><GameName g={game} /></div>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded border border-line bg-surface p-3">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <CcuChart history={history} />
    </div>
  );
}
