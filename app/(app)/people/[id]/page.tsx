import { notFound } from "next/navigation";
import { setMember } from "@/app/actions";
import { Buttons } from "@/components/form";
import { Dashboard } from "@/components/dashboard";
import { ProjectList } from "@/components/project-list";
import { q } from "@/lib/db";
import { requireMember, type Member } from "@/lib/members";
import { isUuid, listActivity, listOpenTasks, listProjects } from "@/lib/projects";

export default async function Person({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember(["superadmin"]);
  const { id } = await params;
  const [m] = isUuid(id) ? await q<Member>("SELECT id, email, name, role, status FROM members WHERE id = $1", [id]) : [];
  if (!m) notFound();
  const [projects, activity, tasks] = await Promise.all([listProjects(me, id), listActivity(me, id), listOpenTasks(me, id)]);
  const runs = projects.filter((p) => p.admin_id === id);
  return (
    <>
      <title>{`${m.name} | Our Research Group`}</title>
      <div className="head"><div><h1>{m.name}</h1><p className="soft">{m.email}, {m.role}, {m.status}</p></div>
        {m.role !== "superadmin" && (m.status === "active" || m.status === "inactive") && <Buttons action={setMember.bind(null, id)} options={[
          m.role === "admin" ? { change: "make-member", label: "Make member", plain: true } : { change: "make-admin", label: "Make admin", plain: true },
          m.status === "active" ? { change: "deactivate", label: "Deactivate", confirm: `Deactivate ${m.name}? They lose access immediately.` } : { change: "activate", label: "Activate" }]} />}
      </div>
      <Dashboard tasks={tasks} projects={projects} activity={activity} holder={m} personId={id} />
      {runs.length > 0 && <section className="sheet"><h2>Runs as admin</h2><ProjectList projects={runs} empty="" /></section>}
    </>
  );
}
