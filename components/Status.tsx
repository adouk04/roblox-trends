import type { Result } from "../lib/data";

/** Empty / error states shared by every page. Returns null when there is nothing to explain. */
export function Status({ result, hasRows }: { result: Result<unknown>; hasRows: boolean }) {
  if (result.status === "error") {
    return <p role="alert" className="rounded border border-line bg-surface p-4">Could not load data: {result.message}</p>;
  }
  if (result.status === "unconfigured") {
    return (
      <p className="rounded border border-line bg-surface p-4">
        No database configured. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, or run with{" "}
        <code>NEXT_PUBLIC_DEMO=1</code> to browse the bundled demo snapshot.
      </p>
    );
  }
  if (!hasRows) {
    return (
      <p className="rounded border border-line bg-surface p-4">
        No data yet. The collector has not stored any snapshots. Run it (or wait for the scheduled GitHub Action) and refresh; history
        starts when the collector first runs.
      </p>
    );
  }
  return null;
}
