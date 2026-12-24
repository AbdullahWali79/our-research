import Link from "next/link";
import { notFound } from "next/navigation";
import { addComment, addLink, answerHandover, editEntry, editLink, editProject, removeLink, setTask, summarize, updateProgress } from "@/app/actions";
import { Buttons, Form } from "@/components/form";
import { LiveScope } from "@/components/live-server";
import { ProjectFields } from "@/components/project-fields";
import { Deadline, Due, shortDate, Track } from "@/components/project-list";
import { Submissions, type Submission } from "@/components/submissions";
import { q } from "@/lib/db";
import { personLabel } from "@/lib/label";
import { requireMember } from "@/lib/members";
import { canEditLink, canManage, canProgress, getProject } from "@/lib/projects";
import { isStuck } from "@/lib/filters";
import { DONE, STAGE_GROUPS, STAGES } from "@/lib/stages";

type Person = { id: string; name: string; email: string; role: string; status: string; in_team: boolean; task: string | null; task_deadline: string | null; task_days: number | null; task_done_at: Date | null; shared_by: string | null; shared_at: Date | null };
const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
const shortUrl = (url: string) => { const u = new URL(url); return u.hostname + (u.pathname === "/" ? "" : u.pathname); };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireMember();
  const { id } = await params;
  const p = await getProject(me, id);
  if (!p) notFound();
  const [people, log, links, submissions] = await Promise.all([
    q<Person>(`SELECT m.id, m.name, m.email, m.role, m.status, pm.member_id IS NOT NULL AS in_team, pm.task, pm.task_deadline, pm.task_done_at,
      pm.task_deadline - (now() AT TIME ZONE 'Asia/Karachi')::date AS task_days, s.name AS shared_by, pm.added_at AS shared_at FROM members m
      LEFT JOIN project_members pm ON pm.member_id = m.id AND pm.project_id = $1
      LEFT JOIN members s ON s.id = pm.added_by
      WHERE m.status = 'active' OR pm.member_id IS NOT NULL OR m.id = $2 ORDER BY m.name`, [id, p.admin_id]),
    q<{ id: string; actor_id: string; name: string; summary: string; body: string; created_at: Date }>(`SELECT a.id, a.actor_id, m.name, a.summary, a.body, a.created_at FROM activity a JOIN members m ON m.id = a.actor_id WHERE project_id = $1 ORDER BY a.created_at DESC LIMIT 200`, [id]),
    q<{ id: string; url: string; title: string; added_by: string; name: string; created_at: Date }>("SELECT l.id, l.url, l.title, l.added_by, m.name, l.created_at FROM links l JOIN members m ON m.id = l.added_by WHERE l.project_id = $1 ORDER BY l.created_at DESC", [id]),
    q<Submission>(`SELECT s.id, s.journal, s.manuscript_id, s.submitted_on, s.status, s.created_by, coalesce((SELECT json_agg(json_build_object(
        'id', e.id, 'kind', e.kind, 'happened_on', e.happened_on, 'comments', e.comments, 'name', m.name, 'actor_id', e.actor_id) ORDER BY e.created_at)
        FROM submission_events e JOIN members m ON m.id = e.actor_id WHERE e.submission_id = s.id), '[]') AS events
      FROM submissions s WHERE s.project_id = $1 ORDER BY s.created_at DESC`, [id]),
  ]);
  const team = people.filter((m) => m.in_team || m.id === p.admin_id);
  const sender = p.handover_from ? people.find((m) => m.id === p.handover_from)?.name ?? "Someone" : null;
  const tasks = team.filter((m) => m.task);
  const mine = team.find((m) => m.id === me.id && m.id !== p.admin_id);
  return (
    <>
      <title>{`${p.title} | Our Research Group`}</title>
      <div className="head"><h1>{p.title}</h1><Link className="btn sm plain" href={`/history?project=${id}`}>History</Link></div>
      {mine && <p className="msg" style={{ marginBottom: 20 }}>{mine.shared_by ? <><b>{mine.shared_by}</b> shared this with you{mine.shared_at ? ` on ${shortDate(mine.shared_at)}` : ""}. </> : "This is shared with you. "}Your responsibility: {mine.task ? <b>{mine.task}</b> : "not written yet."}</p>}
      <div className="cols">
        <div>
          {sender && p.holder_id === me.id && (
            <section className="sheet"><h2>{sender} handed this over to you</h2>
              <div className="stack">
                <Form action={answerHandover.bind(null, id, "accept")} submit="Accept project" />
                <details><summary>Send it back</summary>
                  <Form action={answerHandover.bind(null, id, "return")} submit="Send back" plain><label>Reason<textarea name="reason" required maxLength={5000} /></label></Form>
                </details>
              </div>
            </section>
          )}
          {canProgress(me, p) && (
            <section className="sheet"><h2>Update progress</h2>
              <Form key={`${p.stage}${p.holder_id}${p.handover_from}`} action={updateProgress.bind(null, id)} submit="Update progress">
                <div className="two">
                  <label>Stage<select name="stage" defaultValue={p.stage}>{STAGE_GROUPS.map((g) => <optgroup key={g.label} label={g.label}>{Object.entries(g.stages).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</optgroup>)}</select></label>
                  <label>Hand over to<select name="holder" defaultValue={p.holder_id}>{team.filter((m) => m.status === "active" || m.id === p.holder_id).map((m) => <option key={m.id} value={m.id}>{personLabel(m, team)}{m.id === p.holder_id ? " (has it now)" : ""}</option>)}</select></label>
                </div>
                <label>Note<textarea name="note" maxLength={5000} /></label>
              </Form>
            </section>
          )}
          <Submissions projectId={id} submissions={submissions} meId={me.id} canEdit={canProgress(me, p)} closed={["accepted", "published", "cancelled"].includes(p.stage)} />
          <section className="sheet"><h2>Comments and history</h2>
            <Form action={addComment.bind(null, id)} submit="Comment" reset plain><textarea name="body" aria-label="Comment" required maxLength={5000} /></Form>
            <ul className="list log" style={{ marginTop: 22 }}>
              {log.map((a) => <li key={a.id}><b>{a.name}</b> {a.summary} <span className="soft small">{when(a.created_at)}</span>{a.body && <p>{a.body}</p>}
                {a.body && a.actor_id === me.id && <details key={a.body} style={{ marginTop: 6 }}><summary className="small">Edit</summary>
                  <Form action={editEntry.bind(null, id, a.id)} submit="Save" plain><textarea name="body" aria-label="Edit your text" required maxLength={5000} defaultValue={a.body} /></Form></details>}</li>)}
            </ul>
          </section>
        </div>
        <aside>
          <section className="sheet">
            <h2>{STAGES[p.stage]}</h2><Track stage={p.stage} />
            {isStuck(p) && <p className="soon small" style={{ marginTop: 10 }}>Stuck: no update for {p.quiet_days} days</p>}
            <dl className="facts" style={{ marginTop: 18 }}>
              <dt>With</dt><dd>{p.holder_name}{sender && <div className="soon small">Not accepted yet</div>}</dd>
              <dt>Admin</dt><dd>{p.admin_name}</dd>
              <dt>Deadline</dt><dd><Deadline p={p} /></dd>
              <dt>Link</dt><dd>{p.url ? <a href={p.url} target="_blank" rel="noreferrer">{new URL(p.url).hostname}</a> : <span className="soft">None</span>}
                {canEditLink(me, p) && <details key={p.url ?? ""} style={{ marginTop: 6 }}><summary className="small">Edit</summary>
                  <Form action={editLink.bind(null, id)} submit="Save" plain><input name="url" type="url" aria-label="Project link" placeholder="https://" maxLength={2000} defaultValue={p.url ?? ""} /></Form></details>}</dd>
              </dl>
            {p.description && <p className="log" style={{ whiteSpace: "pre-wrap", marginTop: 16 }}>{p.description}</p>}
          </section>
          <section className="sheet"><h2>Team</h2>{tasks.length > 0 && <p className="soft small" style={{ marginBottom: 14 }}>{tasks.filter((m) => m.task_done_at).length} of {tasks.length} tasks done</p>}<ul className="list">{team.map((m) => (
            <li key={m.id}><b>{m.name}</b>{m.status !== "active" && " (inactive)"}
              {m.id === p.admin_id ? <div className="small">Admin</div> : <div className="small">{m.task || <span className="soft">No responsibility written yet</span>}
                {m.task_done_at ? <div><b>Done</b> <span className="soft">{shortDate(m.task_done_at)}</span></div> : m.task_deadline && <div>Due <Due date={m.task_deadline} days={DONE.includes(p.stage) || p.stage === "on_hold" ? null : m.task_days} /></div>}
                {m.shared_by && <div className="soft">Shared by {m.shared_by}{m.shared_at && `, ${shortDate(m.shared_at)}`}</div>}</div>}
              {m.task && m.id !== p.admin_id && (m.id === me.id || canManage(me, p)) && <div style={{ marginTop: 8 }}><Form key={String(!!m.task_done_at)} action={setTask.bind(null, id, m.id, !m.task_done_at)} submit={m.task_done_at ? "Open again" : "Mark done"} plain /></div>}
            </li>))}</ul></section>
          <section className="sheet"><h2>Links</h2>
            {links.length > 0 && <ul className="list" style={{ marginBottom: 22 }}>{links.map((l) => <li key={l.id}><a href={l.url} target="_blank" rel="noreferrer">{l.title || shortUrl(l.url)}</a><div className="soft small">{l.name}, {when(l.created_at)}</div>
              {(l.added_by === me.id || canManage(me, p)) && <div style={{ marginTop: 8 }}><Buttons action={removeLink.bind(null, id, l.id)} options={[{ change: "remove", label: "Remove", plain: true, confirm: "Remove this link?" }]} /></div>}</li>)}</ul>}
            <Form action={addLink.bind(null, id)} submit="Add link" reset plain>
              <label>Link<input name="url" type="url" required maxLength={2000} placeholder="https://" /></label>
              <label>What it is (optional)<input name="title" maxLength={200} /></label>
            </Form>
          </section>
          <section className="sheet"><h2>AI summary</h2><Form action={summarize.bind(null, id)} submit="Summarise status" plain /></section>
          {canManage(me, p) && (
            <section className="sheet"><details><summary>Edit project</summary>
              <Form key={p.updated_at.toISOString()} action={editProject.bind(null, id)} submit="Save changes">
                <ProjectFields project={p} people={people.filter((m) => m.id !== p.admin_id)} tasks={Object.fromEntries(team.filter((m) => m.in_team).map((m) => [m.id, { task: m.task ?? "", due: m.task_deadline }]))} />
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
