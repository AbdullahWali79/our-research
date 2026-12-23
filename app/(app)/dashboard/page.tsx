import type { Metadata } from "next";
import Link from "next/link";
import { Dashboard, type GroupPerson } from "@/components/dashboard";
import { ProjectFilterBar } from "@/components/filter-bar";
import { LiveScope } from "@/components/live-server";
import { q } from "@/lib/db";
import { NO_FILTER, projectsHref } from "@/lib/filters";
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
    <>
      <div className="head"><h1>Dashboard</h1>{staff && <Link className="btn" href="/projects/new">Start a project</Link>}</div>
      {waiting > 0 && <p className="msg" style={{ marginBottom: 20 }}><Link href="/people">{waiting} request{waiting === 1 ? "" : "s"} to join</Link> waiting for approval.</p>}
      {toAccept.map((p) => <p key={p.id} className="msg" style={{ marginBottom: 20 }}><Link href={`/projects/${p.id}`}>{p.title}</Link> was handed over to you. Accept it or send it back.</p>)}
      {projects.length > 0 && <ProjectFilterBar projects={projects} filter={NO_FILTER} />}
      <Dashboard tasks={tasks} projects={projects} activity={activity} holder={me} people={people} />
      <LiveScope me={me} scope="projects" />
      {staff && <LiveScope me={me} scope="people" />}
    </>
  );
}
