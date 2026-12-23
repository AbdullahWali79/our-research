import { notFound } from "next/navigation";
import { addComment, editProject, summarize, updateProgress } from "@/app/actions";
import { Form } from "@/components/form";
import { LiveScope } from "@/components/live-server";
import { ProjectFields } from "@/components/project-fields";
import { Deadline, shortDate, Track } from "@/components/project-list";
import { Upload } from "@/components/upload";
import { q } from "@/lib/db";
import { personLabel } from "@/lib/label";
import { requireMember } from "@/lib/members";
import { canManage, canProgress, getProject } from "@/lib/projects";
import { STAGE_GROUPS, STAGES } from "@/lib/stages";

type Person = { id: string; name: string; email: string; role: string; status: string; in_team: boolean; task: string | null; shared_by: string | null; shared_at: Date | null };
const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
const size = (n: number) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`);

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const { id } = await params;
  const p = await getProject(me, id);
  if (!p) notFound();
  const [people, log, files] = await Promise.all([
    q<Person>(`SELECT m.id, m.name, m.email, m.role, m.status, pm.member_id IS NOT NULL AS in_team, pm.task, s.name AS shared_by, pm.added_at AS shared_at FROM members m
      LEFT JOIN project_members pm ON pm.member_id = m.id AND pm.project_id = $1
      LEFT JOIN members s ON s.id = pm.added_by
      WHERE m.status = 'active' OR pm.member_id IS NOT NULL OR m.id = $2 ORDER BY m.name`, [id, p.admin_id]),
    q<{ id: string; name: string; summary: string; body: string; created_at: Date }>(`SELECT a.id, m.name, a.summary, a.body, a.created_at FROM activity a JOIN members m ON m.id = a.actor_id WHERE project_id = $1 ORDER BY a.created_at DESC LIMIT 200`, [id]),
    q<{ id: string; name: string; size: string; uploader: string; created_at: Date }>(`SELECT f.id, f.name, f.size, m.name AS uploader, f.created_at FROM files f JOIN members m ON m.id = f.uploader_id WHERE project_id = $1 ORDER BY f.created_at DESC`, [id]),
  ]);
  const team = people.filter((m) => m.in_team || m.id === p.admin_id);
  const mine = team.find((m) => m.id === me.id && m.id !== p.admin_id);
  return (
    <>
      <title>{`${p.title} | Our Research Group`}</title>
      <div className="head"><h1>{p.title}</h1></div>
      {mine && <p className="msg" style={{ marginBottom: 20 }}>{mine.shared_by ? <><b>{mine.shared_by}</b> shared this with you{mine.shared_at ? ` on ${shortDate(mine.shared_at)}` : ""}. </> : "This is shared with you. "}Your responsibility: {mine.task ? <b>{mine.task}</b> : "not written yet."}</p>}
      <div className="cols">
        <div>
          {canProgress(me, p) && (
            <section className="sheet"><h2>Update progress</h2>
              <Form key={`${p.stage}${p.holder_id}`} action={updateProgress.bind(null, id)} submit="Update progress">
                <div className="two">
                  <label>Stage<select name="stage" defaultValue={p.stage}>{STAGE_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{Object.entries(g.stages).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</optgroup>)}</select></label>
                  <label>Hand over to<select name="holder" defaultValue={p.holder_id}>{team.filter((m) => m.status === "active" || m.id === p.holder_id).map((m) => <option key={m.id} value={m.id}>{personLabel(m, team)}{m.id === p.holder_id ? " (has it now)" : ""}</option>)}</select></label>
                </div>
                <label>Note<textarea name="note" maxLength={5000} /></label>
              </Form>
            </section>
          )}
          <section className="sheet"><h2>Comments and history</h2>
            <Form action={addComment.bind(null, id)} submit="Comment" reset plain><textarea name="body" aria-label="Comment" required maxLength={5000} /></Form>
            <ul className="list log" style={{ marginTop: 22 }}>
              {log.map((a) => <li key={a.id}><b>{a.name}</b> {a.summary} <span className="soft small">{when(a.created_at)}</span>{a.body && <p>{a.body}</p>}</li>)}
            </ul>
          </section>
        </div>
        <aside>
          <section className="sheet">
            <h2>{STAGES[p.stage]}</h2><Track stage={p.stage} />
            <dl className="facts" style={{ marginTop: 18 }}>
              <dt>With</dt><dd>{p.holder_name}</dd>
              <dt>Admin</dt><dd>{p.admin_name}</dd>
              <dt>Deadline</dt><dd><Deadline p={p} /></dd>
              <dt>Link</dt><dd>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{new URL(p.url).hostname}</a> : <span className="soft">None</span>}</dd>
              </dl>
            {p.description && <p className="log" style={{ whiteSpace: "pre-wrap", marginTop: 16 }}>{p.description}</p>}
          </section>
          <section className="sheet"><h2>Team</h2><ul className="list">{team.map((m) => (
            <li key={m.id}><b>{m.name}</b>{m.status !== "active" && " (inactive)"}
              {m.id === p.admin_id ? <div className="small">Admin</div> : <div className="small">{m.task || <span className="soft">No responsibility written yet</span>}{m.shared_by && <div className="soft">Shared by {m.shared_by}{m.shared_at && `, ${shortDate(m.shared_at)}`}</div>}</div>}
            </li>))}</ul></section>
          <section className="sheet"><h2>Files</h2>
            {files.length > 0 && <ul className="list" style={{ marginBottom: 18 }}>{files.map((f) => <li key={f.id}><a href={`/api/files/${f.id}`}>{f.name}</a><div className="soft small">{size(Number(f.size))}, {f.uploader}, {when(f.created_at)}</div></li>)}</ul>}
            <Upload projectId={id} />
          </section>
          <section className="sheet"><h2>AI summary</h2><Form action={summarize.bind(null, id)} submit="Summarise status" plain /></section>
          {canManage(me, p) && (
            <section className="sheet"><details><summary>Edit project</summary>
              <Form key={p.updated_at.toISOString()} action={editProject.bind(null, id)} submit="Save changes">
                <ProjectFields project={p} people={people.filter((m) => m.id !== p.admin_id)} tasks={Object.fromEntries(team.filter((m) => m.in_team).map((m) => [m.id, m.task ?? ""]))} />
                {me.role === "superadmin" && <label>Project admin<select name="admin" defaultValue={p.admin_id}>{people.filter((m) => m.role !== "member" || m.id === p.admin_id).map((m) => <option key={m.id} value={m.id}>{personLabel(m, people)}</option>)}</select></label>}
              </Form>
            </details></section>
          )}
        </aside>
      </div>
      <LiveScope me={me} scope={id} />
    </>
  );
}
