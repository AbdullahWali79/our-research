import type { Metadata } from "next";
import Link from "next/link";
import { markAlertsRead } from "@/app/actions";
import { FilterBar } from "@/components/filter-bar";
import { q } from "@/lib/db";
import { param, type Params } from "@/lib/filters";
import { requireMember } from "@/lib/members";

export const metadata: Metadata = { title: "Alerts" };
const STATES: [string, string][] = [["unread", "Unread"], ["read", "Read"]];

export default async function Alerts({ searchParams }: { searchParams: Promise<Params> }) {
  const me = await requireMember();
  const params = await searchParams;
  const search = param(params, "q"), state = STATES.find(([k]) => k === param(params, "state"))?.[0] ?? "";
  const rows = await q<{ id: string; body: string; project_id: string | null; read_at: Date | null; created_at: Date }>(`SELECT id, body, project_id, read_at, created_at FROM notifications
    WHERE member_id = $1 AND strpos(lower(body), lower($2::text)) > 0 AND ($3::text = '' OR (read_at IS NULL) = ($3 = 'unread'))
    ORDER BY created_at DESC LIMIT 100`, [me.id, search, state]);
  return (
    <>
      <div className="head"><h1>Alerts</h1>{rows.some((r) => !r.read_at) && <form action={markAlertsRead}><button className="btn plain">Mark all as read</button></form>}</div>
      <FilterBar action="/alerts" search={search} hint="Words in the alert" clearHref="/alerts" selects={[{ name: "state", label: "Show", any: "All alerts", value: state, options: STATES }]} />
      <section className="sheet">{rows.length ? <ul className="list">{rows.map((r) => (
        <li key={r.id} style={{ fontWeight: r.read_at ? 400 : 600 }}>{r.project_id ? <Link href={`/projects/${r.project_id}`}>{r.body}</Link> : <Link href={me.role === "member" ? "/projects" : "/people"}>{r.body}</Link>}
          <div className="soft small" style={{ fontWeight: 400 }}>{r.created_at.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}</div></li>
      ))}</ul> : <p className="soft">{search || state ? "No alerts match this filter." : "Handovers, comments and deadline reminders will show up here."}</p>}</section>
    </>
  );
}
