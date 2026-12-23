import "server-only";
import { createRealtime, rawSql } from "@neon/realtime/server";
import { q } from "./db";
import type { Member } from "./members";
import { isUuid, liveProject, liveProjects } from "./projects";

let realtime: ReturnType<typeof createRealtime> | undefined;
const server = () =>
  (realtime ??= createRealtime({
    secret: process.env.NEON_REALTIME_SECRET!,
    db: new URL(process.env.DATABASE_URL!).pathname.slice(1),
    debugMode: process.env.NODE_ENV === "development",
  }));

export type LiveRow = { id: string; version: string };
export type SealedScope = { sealed: Awaited<ReturnType<typeof seal>>; rows: LiveRow[] };

/** scope: "projects", "people", "alerts" or a project id. Every query is limited to the signed-in member. */
function liveQuery(me: Member, scope: string): { text: string; params: string[] } | null {
  if (scope === "projects") return { text: liveProjects.text, params: [me.id] };
  if (scope === "alerts")
    return { text: "SELECT id::text AS id, (read_at IS NOT NULL)::text AS version FROM notifications WHERE member_id = $1::uuid", params: [me.id] };
  if (scope === "people")
    return {
      text: `SELECT m.id::text AS id, m.role || ' ' || m.status AS version FROM members m JOIN members me ON me.id = $1::uuid
        AND me.status = 'active' AND me.role IN ('superadmin','admin')`,
      params: [me.id],
    };
  return isUuid(scope) ? { text: liveProject.text, params: [me.id, scope] } : null;
}

const seal = (text: string, params: string[]) => server().seal({ query: rawSql<LiveRow>(text, params) });

export async function sealLive(me: Member, scope: string) {
  const query = liveQuery(me, scope);
  return query && seal(query.text, query.params);
}

/** The sealed query plus its rows right now, so a change before the browser connects is noticed too. */
export async function openLive(me: Member, scope: string): Promise<SealedScope | null> {
  const query = liveQuery(me, scope);
  if (!query) return null;
  const [sealed, rows] = await Promise.all([seal(query.text, query.params), q<LiveRow>(query.text, query.params)]);
  return { sealed, rows };
}
