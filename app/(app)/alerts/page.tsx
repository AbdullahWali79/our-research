import type { Metadata } from "next";
import Link from "next/link";
import { markAlertsRead } from "@/app/actions";
import { q } from "@/lib/db";
import { requireMember } from "@/lib/members";

export const metadata: Metadata = { title: "Alerts" };
export default async function Alerts() {
  const me = await requireMember();
  const rows = await q<{ id: string; body: string; project_id: string | null; read_at: Date | null; created_at: Date }>("SELECT id, body, project_id, read_at, created_at FROM notifications WHERE member_id = $1 ORDER BY created_at DESC LIMIT 100", [me.id]);
  return (
    <>
      <div className="head"><h1>Alerts</h1>{rows.some((r) => !r.read_at) && <form action={markAlertsRead}><button className="btn plain">Mark all as read</button></form>}</div>
      <section className="sheet">{rows.length ? <ul className="list">{rows.map((r) => (
        <li key={r.id} style={{ fontWeight: r.read_at ? 400 : 600 }}>{r.project_id ? <Link href={`/projects/${r.project_id}`}>{r.body}</Link> : <Link href={me.role === "member" ? "/projects" : "/people"}>{r.body}</Link>}
          <div className="soft small" style={{ fontWeight: 400 }}>{r.created_at.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" })}</div></li>
      ))}</ul> : <p className="soft">Handovers, comments and deadline reminders will show up here.</p>}</section>
    </>
  );
}
