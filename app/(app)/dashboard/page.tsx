import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Dashboard, type GroupPerson } from "@/components/dashboard";
import { LiveScope } from "@/components/live-server";
import { q } from "@/lib/db";
import { projectsHref } from "@/lib/filters";
import { requireMember } from "@/lib/members";
import { listActivity, listOpenTasks, listProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const me = await requireMember();
  const boss = me.role === "superadmin", staff = me.role !== "member";
  const [projects, activity, tasks, members] = await Promise.all([
    listProjects(me),
    listActivity(me),
    listOpenTasks(me),
    staff ? q<{ id: string; name: string; status: string }>("SELECT id, name, status FROM members WHERE status IN ('active','pending') ORDER BY name") : [],
  ]);
  const toAccept = projects.filter((p) => p.holder_id === me.id && p.handover_from);
  const waiting = members.filter((m) => m.status === "pending").length;
  // The superadmin opens anyone's own dashboard; others see who holds the projects they can already see.
  const people: GroupPerson[] = boss
    ? members.filter((m) => m.status === "active").map((m) => ({ id: m.id, name: m.name, href: `/people/${m.id}` }))
    : [...new Map(projects.map((p) => [p.holder_id, p.holder_name]))].map(([id, name]) => ({ id, name, href: projectsHref("mine", id) }));
  return (
    <div className="dash">
      <div className="head"><h1>Dashboard</h1>
        {projects.length > 0 && <Form action="/projects" role="search"><input type="search" name="q" aria-label="Search projects" placeholder="Search projects or people" maxLength={100} /></Form>}
        {staff && <Link className="btn" href="/projects/new">Start a project</Link>}</div>
      {(waiting > 0 || toAccept.length > 0) && <div className="msg todo">
        {toAccept.length === 1 && <div className="cut" title={toAccept[0].title}>To accept: <Link href={`/projects/${toAccept[0].id}`}>{toAccept[0].title}</Link></div>}
        {toAccept.length > 1 && <details><summary>{toAccept.length} projects to accept or send back</summary>{toAccept.map((p) => <div key={p.id} className="cut" title={p.title}><Link href={`/projects/${p.id}`}>{p.title}</Link></div>)}</details>}
        {waiting > 0 && <Link href="/people">{waiting} request{waiting === 1 ? "" : "s"} to join</Link>}
      </div>}
      <Dashboard tasks={tasks} projects={projects} activity={activity} holder={me} people={people} />
      <LiveScope me={me} scope="projects" />
      {staff && <LiveScope me={me} scope="people" />}
    </div>
  );
}
