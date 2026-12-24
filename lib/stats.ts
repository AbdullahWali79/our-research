import "server-only";
import { q } from "./db";

/** Public figures: how many projects are at each stage. Never add titles, people or ids here; anyone can read this. */
export type Stats = { stages: Record<string, number>; at: string };

const HIDDEN = ["on_hold", "rejected", "cancelled"];
const KEEP_MS = 10_000;
let last: Stats | undefined;

export async function publicStats(): Promise<Stats> {
  // Many visitors poll this, so one answer is shared for a few seconds.
  if (last && Date.now() - Date.parse(last.at) < KEEP_MS) return last;
  const rows = await q<{ stage: string; n: number }>("SELECT stage, count(*)::int AS n FROM projects WHERE stage <> ALL($1::text[]) GROUP BY stage", [HIDDEN]);
  return (last = { stages: Object.fromEntries(rows.map((r) => [r.stage, r.n])), at: new Date().toISOString() });
}
