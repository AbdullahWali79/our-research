import type { Metadata } from "next";
import Link from "next/link";
import { addMember, setMember } from "@/app/actions";
import { Buttons, Form } from "@/components/form";
import { FilterBar } from "@/components/filter-bar";
import { LiveScope } from "@/components/live-server";
import { q } from "@/lib/db";
import { matches, param, type Params } from "@/lib/filters";
import { requireMember } from "@/lib/members";

export const metadata: Metadata = { title: "People" };
type Row = { id: string; name: string; email: string; role: string; status: string; verified: boolean; holding: number };

const ROLES: [string, string][] = [["superadmin", "Superadmin"], ["admin", "Admin"], ["member", "Member"]];
const STATUSES: [string, string][] = [["active", "Active"], ["inactive", "Inactive"], ["pending", "Waiting for approval"]];

export default async function People({ searchParams }: { searchParams: Promise<Params> }) {
  const me = await requireMember(["superadmin", "admin"]);
  const params = await searchParams;
  const search = param(params, "q");
  const role = ROLES.find(([k]) => k === param(params, "role"))?.[0] ?? "", status = STATUSES.find(([k]) => k === param(params, "status"))?.[0] ?? "";
  const all = await q<Row>(`SELECT m.id, m.name, m.email, m.role, m.status, coalesce(u."emailVerified", false) AS verified,
      (SELECT count(*)::int FROM projects p WHERE p.holder_id = m.id) AS holding
    FROM members m LEFT JOIN neon_auth."user" u ON lower(u.email) = m.email
    WHERE m.status <> 'rejected' ORDER BY (m.role = 'superadmin') DESC, (m.role = 'admin') DESC, m.name`);
  const rows = all.filter((r) => (!role || r.role === role) && (!status || r.status === status) && matches(search, r.name, r.email));
  const waiting = rows.filter((r) => r.status === "pending");
  const people = rows.filter((r) => r.status !== "pending");
  return (
    <>
      <div className="head"><h1>People</h1></div>
      <FilterBar action="/people" search={search} hint="Name or email" clearHref="/people" selects={[
        { name: "role", label: "Role", any: "Any role", value: role, options: ROLES },
        { name: "status", label: "Status", any: "Any status", value: status, options: STATUSES },
      ]} />
      <div className="cols">
        <div>
          {waiting.length > 0 && <section className="sheet"><h2>Requests to join</h2><ul className="list">{waiting.map((r) => (
            <li key={r.id} className="person"><div><b>{r.name}</b><div className="soft small">{r.email}</div></div><span className="small">Email verified</span>
              <Buttons action={setMember.bind(null, r.id)} options={[{ change: "approve", label: "Approve" }, { change: "reject", label: "Reject", plain: true, confirm: `Reject ${r.name}'s request?` }]} /></li>
          ))}</ul></section>}
          {!rows.length && <p className="sheet soft">Nobody matches this filter.</p>}
          {people.length > 0 && <section className="sheet"><h2>{people.length === all.filter((r) => r.status !== "pending").length ? "Everyone" : "Matching people"} ({people.length})</h2><ul className="list">{people.map((r) => (
            <li key={r.id} className="person">
              <div>{me.role === "superadmin" ? <Link href={`/people/${r.id}`}><b>{r.name}</b></Link> : <b>{r.name}</b>}<div className="soft small">{r.email}</div></div>
              <div className="small"><span style={{ textTransform: "capitalize" }}>{r.role}</span>{r.status === "inactive" && <span className="late">, inactive</span>}<br /><span className="soft">{r.verified ? "Email verified" : "Email not verified yet"}, has {r.holding} project{r.holding === 1 ? "" : "s"}</span></div>
              {me.role === "superadmin" && r.role !== "superadmin" ? <Buttons action={setMember.bind(null, r.id)} options={[r.status === "active" ? { change: "deactivate", label: "Deactivate", plain: true, confirm: `Deactivate ${r.name}? They lose access immediately.` } : { change: "activate", label: "Activate" }]} /> : <span />}
            </li>
          ))}</ul></section>}
        </div>
        <aside className="sheet"><h2>Add a person</h2>
          <Form action={addMember} submit="Add and create login" reset>
            <label>Full name<input name="name" required maxLength={100} /></label>
            <label>Email<input name="email" type="email" required maxLength={200} /></label>
            {me.role === "superadmin" && <label>Role<select name="role"><option value="member">Member</option><option value="admin">Admin (can start projects)</option></select></label>}
          </Form>
        </aside>
      </div>
      <LiveScope me={me} scope="people" />
    </>
  );
}
