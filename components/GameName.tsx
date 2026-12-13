import Image from "next/image";
import Link from "next/link";
import type { TopGame } from "../shared/types";

export function GameName({ g }: { g: Pick<TopGame, "universe_id" | "name" | "icon_url" | "creator_name"> }) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      {g.icon_url ? (
        <Image src={g.icon_url} alt="" width={40} height={40} unoptimized className="rounded" />
      ) : (
        <span aria-hidden className="h-10 w-10 rounded bg-line" />
      )}
      <div className="min-w-0">
        <Link href={`/game/${g.universe_id}`} className="font-medium hover:underline">{g.name}</Link>
        {g.creator_name && <div className="truncate text-xs text-muted">{g.creator_name}</div>}
      </div>
    </div>
  );
}
