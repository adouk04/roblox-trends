import { Status } from "../components/Status";
import { TopTable } from "../components/TopTable";
import { getTopGames } from "../lib/data";

export const revalidate = 60;

export default async function Home() {
  const r = await getTopGames();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Top Roblox games</h1>
      <p className="text-muted">Live players, visits and like ratio for the games on Roblox&apos;s charts. Click a column header to sort.</p>
      <Status result={r} hasRows={r.data.length > 0} />
      {r.data.length > 0 && <TopTable games={r.data} />}
    </div>
  );
}
