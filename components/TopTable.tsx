"use client";

import { useMemo, useState } from "react";
import { compact } from "../shared/metrics";
import type { TopGame } from "../shared/types";
import { fmtDelta, fmtPct, gameLikePct } from "../lib/format";
import { GameName } from "./GameName";

type Key = "rank" | "playing" | "visits" | "like" | "genre";

const cols: { key: Key; label: string; numeric: boolean }[] = [
  { key: "rank", label: "#", numeric: true },
  { key: "genre", label: "Genre", numeric: false },
  { key: "playing", label: "Players", numeric: true },
  { key: "visits", label: "Visits", numeric: true },
  { key: "like", label: "Like %", numeric: true },
];

function value(g: TopGame, key: Key): number | string | null {
  switch (key) {
    case "rank": return g.rank;
    case "playing": return g.playing;
    case "visits": return g.visits;
    case "like": return gameLikePct(g);
    case "genre": return g.genre;
  }
}

export function TopTable({ games }: { games: TopGame[] }) {
  const [key, setKey] = useState<Key>("playing");
  const [dir, setDir] = useState<"asc" | "desc">("desc");

  const rows = useMemo(() => {
    const sign = dir === "asc" ? 1 : -1;
    return [...games].sort((a, b) => {
      const x = value(a, key), y = value(b, key);
      if (x == null && y == null) return 0;
      if (x == null) return 1; // nulls always last
      if (y == null) return -1;
      return (typeof x === "string" ? x.localeCompare(y as string) : x - (y as number)) * sign;
    });
  }, [games, key, dir]);

  function toggle(k: Key) {
    if (k === key) setDir(dir === "asc" ? "desc" : "asc");
    else { setKey(k); setDir(k === "genre" || k === "rank" ? "asc" : "desc"); }
  }

  const aria = (k: Key) => (k === key ? (dir === "asc" ? "ascending" : "descending") : "none");
  const th = (k: Key) => cols.find((c) => c.key === k)!;

  return (
    <div className="overflow-x-auto rounded border border-line bg-surface">
      <table className="w-full text-sm">
        <caption className="sr-only">Top Roblox games. Column headers are buttons that sort the table.</caption>
        <thead className="border-b border-line text-left">
          <tr>
            {(["rank"] as Key[]).map((k) => (
              <th key={k} scope="col" aria-sort={aria(k)} className="p-2 text-right">
                <button onClick={() => toggle(k)} className="font-semibold">{th(k).label}{k === key ? (dir === "asc" ? " ▲" : " ▼") : ""}</button>
              </th>
            ))}
            <th scope="col" className="p-2">Game</th>
            {(["genre", "playing"] as Key[]).map((k) => (
              <th key={k} scope="col" aria-sort={aria(k)} className={`p-2 ${th(k).numeric ? "text-right" : ""}`}>
                <button onClick={() => toggle(k)} className="font-semibold">{th(k).label}{k === key ? (dir === "asc" ? " ▲" : " ▼") : ""}</button>
              </th>
            ))}
            <th scope="col" className="p-2 text-right">Δ 24h</th>
            {(["visits", "like"] as Key[]).map((k) => (
              <th key={k} scope="col" aria-sort={aria(k)} className="p-2 text-right">
                <button onClick={() => toggle(k)} className="font-semibold">{th(k).label}{k === key ? (dir === "asc" ? " ▲" : " ▼") : ""}</button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((g) => (
            <tr key={g.universe_id} className="border-b border-line last:border-0">
              <td className="p-2 text-right tabular-nums text-muted">{g.rank ?? "-"}</td>
              <td className="p-2"><GameName g={g} /></td>
              <td className="p-2">{g.genre ?? "-"}</td>
              <td className="p-2 text-right tabular-nums">{g.playing.toLocaleString("en-US")}</td>
              <td className={`p-2 text-right tabular-nums ${g.ccu_delta_24h == null ? "text-muted" : g.ccu_delta_24h >= 0 ? "text-up" : "text-down"}`}>
                {fmtDelta(g.ccu_delta_24h)}
              </td>
              <td className="p-2 text-right tabular-nums">{compact(g.visits)}</td>
              <td className="p-2 text-right tabular-nums">{fmtPct(gameLikePct(g))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
