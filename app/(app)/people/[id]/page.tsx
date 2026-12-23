import { notFound } from "next/navigation";
import { setMember } from "@/app/actions";
import { Buttons } from "@/components/form";
import { ProjectList } from "@/components/project-list";
import { q } from "@/lib/db";
import { requireMember, type Member } from "@/lib/members";
import { isUuid, listProjects } from "@/lib/projects";

export default async function Person({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember(["superadmin"]);
  const { id } = await params;
  const [m] = isUuid(id) ? await q<Member>("SELECT id, email, name, role, status FROM members WHERE id = $1", [id]) : [];
  if (!m) notFound();
  const all = await listProjects(me);
  const runs = all.filter((p) => p.admin_id === id), holds = all.filter((p) => p.holder_id === id);
  return (
    <>
      <title>{`${m.name} | Our Research Group`}</title>
      <div className="head"><div><h1>{m.name}</h1><p className="soft">{m.email}, {m.role}, {m.status}</p></div>
        {m.role !== "superadmin" && (m.status === "active" || m.status === "inactive") && <Buttons action={setMember.bind(null, id)} options={[
          m.role === "admin" ? { change: "make-member", label: "Make member", plain: true } : { change: "make-admin", label: "Make admin", plain: true },
          m.status === "active" ? { change: "deactivate", label: "Deactivate", confirm: `Deactivate ${m.name}? They lose access immediately.` } : { change: "activate", label: "Activate" }]} />}
      </div>
      <section className="sheet"><h2>Runs as admin</h2><ProjectList projects={runs} empty="No projects." /></section>
      <section className="sheet"><h2>Has now</h2><ProjectList projects={holds} empty="No projects are with this person." /></section>
    </>
  );
}
