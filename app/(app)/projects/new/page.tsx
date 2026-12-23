import type { Metadata } from "next";
import { createProject } from "@/app/actions";
import { Form } from "@/components/form";
import { ProjectFields } from "@/components/project-fields";
import { q } from "@/lib/db";
import { personLabel } from "@/lib/label";
import { requireMember } from "@/lib/members";

export const metadata: Metadata = { title: "Start a project" };
export default async function NewProject() {
  const me = await requireMember(["superadmin", "admin"]);
  const people = await q<{ id: string; name: string; email: string }>("SELECT id, name, email FROM members WHERE status = 'active' AND id <> $1 ORDER BY name", [me.id]);
  return (
    <>
      <div className="head"><h1>Start a project</h1></div>
      <section className="sheet" style={{ maxWidth: 720 }}>
        <Form action={createProject} submit="Start project">
          <ProjectFields people={people} />
          <label>Hand over to<select name="holder" defaultValue={me.id}><option value={me.id}>{me.name} (me)</option>{people.map((m) => <option key={m.id} value={m.id}>{personLabel(m, people)}</option>)}</select><small>This person is added to the team automatically.</small></label>
          <label>First comment<textarea name="comment" maxLength={5000} /></label>
        </Form>
      </section>
    </>
  );
}
