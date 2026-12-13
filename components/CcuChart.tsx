"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HistoryPoint } from "../shared/types";

/** CCU line chart with a data table fallback for screen readers and anyone who prefers numbers. */
export function CcuChart({ history }: { history: HistoryPoint[] }) {
  const data = history.map((p) => ({ t: new Date(p.captured_at).getTime(), playing: p.playing }));
  return (
    <section aria-labelledby="ccu-h">
      <h2 id="ccu-h" className="mb-2 text-lg font-semibold">Concurrent players (last 7 days)</h2>
      {data.length < 2 ? (
        <p className="rounded border border-line bg-surface p-4 text-sm">
          Only {data.length} data point{data.length === 1 ? "" : "s"} so far. A chart needs at least two collector runs; history begins when the collector starts.
        </p>
      ) : (
        <div role="img" aria-label={`Line chart of concurrent players over time, ${data.length} points. A data table follows.`} className="h-72 rounded border border-line bg-surface p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
              <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tick={{ fill: "var(--muted)", fontSize: 12 }}
                tickFormatter={(t: number) => new Date(t).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric" })} />
              <YAxis tick={{ fill: "var(--muted)", fontSize: 12 }} width={60} />
              <Tooltip labelFormatter={(t) => new Date(t as number).toLocaleString()} contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} />
              <Line type="monotone" dataKey="playing" name="Players" stroke="var(--accent)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <details className="mt-3">
        <summary className="cursor-pointer text-sm underline">Show data as a table</summary>
        <div className="mt-2 max-h-72 overflow-auto rounded border border-line bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Concurrent players by capture time</caption>
            <thead><tr className="text-left"><th scope="col" className="p-2">Captured</th><th scope="col" className="p-2 text-right">Players</th></tr></thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.captured_at} className="border-t border-line">
                  <td className="p-2">{new Date(p.captured_at).toLocaleString("en-US")}</td>
                  <td className="p-2 text-right tabular-nums">{p.playing.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
