import { addSubmission, editDecision, editSubmission, recordDecision } from "@/app/actions";
import { NEXT_EVENTS, SUBMISSION_EVENTS } from "@/lib/stages";
import { Form } from "./form";

export type Submission = {
  id: string; journal: string; manuscript_id: string; submitted_on: string; status: string; created_by: string;
  events: { id: string; kind: string; happened_on: string; comments: string; name: string; actor_id: string }[];
};
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });

const Fields = ({ s }: { s?: Submission }) => (
  <>
    <label>Journal<input name="journal" required maxLength={300} defaultValue={s?.journal} /></label>
    <div className="two">
      <label>Submitted on<input name="submitted_on" type="date" required max={today()} defaultValue={s?.submitted_on ?? today()} /></label>
      <label>Manuscript ID<input name="manuscript" maxLength={100} placeholder="Can be added later" defaultValue={s?.manuscript_id} /></label>
    </div>
  </>
);

/** Every journal the paper went to, newest first, with each decision and its reviewer comments. */
export function Submissions({ projectId, submissions, meId, canEdit, closed }: { projectId: string; meId: string; submissions: Submission[]; canEdit: boolean; closed: boolean }) {
  const open = submissions.find((s) => s.status in NEXT_EVENTS);
  return (
    <section className="sheet"><h2>Journal submissions</h2>
      {submissions.length ? <ul className="list">{submissions.map((s) => (
        <li key={s.id}>
          <div className="split"><b>{s.journal}</b><span className={s.status === "rejected" ? "late" : ""}>{SUBMISSION_EVENTS[s.status]?.label ?? "Under review"}</span></div>
          <div className="soft small">Submitted {day(s.submitted_on)}, {s.manuscript_id ? `manuscript ${s.manuscript_id}` : "no manuscript ID yet"}</div>
          {s.events.map((e) => (
            <div key={e.id} className="log event"><b>{SUBMISSION_EVENTS[e.kind]?.label ?? e.kind}</b> <span className="soft small">{day(e.happened_on)}, recorded by {e.name}</span>
              {e.comments && <p>{e.comments}</p>}
              {e.actor_id === meId && <details key={e.comments} style={{ marginTop: 6 }}><summary className="small">{e.comments ? "Edit comments" : "Add comments"}</summary>
                <Form action={editDecision.bind(null, projectId, e.id)} submit="Save" plain><textarea name="comments" aria-label="Reviewer comments" maxLength={20000} defaultValue={e.comments} /></Form></details>}</div>
          ))}
          {(canEdit || s.created_by === meId) && <details style={{ marginTop: 10 }}><summary className="small">Edit submission</summary>
            <Form key={`${s.journal}${s.manuscript_id}${s.submitted_on}`} action={editSubmission.bind(null, projectId, s.id)} submit="Save details" plain><Fields s={s} /></Form></details>}
        </li>
      ))}</ul> : <p className="soft">Not submitted to a journal yet.</p>}
      {canEdit && open && <details style={{ marginTop: 18 }}><summary>Record what {open.journal} decided</summary>
        <Form key={`${open.id}${open.events.length}`} action={recordDecision.bind(null, projectId, open.id)} submit="Record">
          <div className="two">
            <label>What happened<select name="kind" required defaultValue=""><option value="" disabled>Choose</option>{NEXT_EVENTS[open.status].map((k) => <option key={k} value={k}>{SUBMISSION_EVENTS[k].label}</option>)}</select></label>
            <label>Date<input name="happened_on" type="date" required max={today()} defaultValue={today()} /></label>
          </div>
          <label>Reviewer comments<textarea name="comments" maxLength={20000} /></label>
        </Form></details>}
      {canEdit && !open && !closed && <details style={{ marginTop: 18 }}><summary>{submissions.length ? "Submit to another journal" : "Add a submission"}</summary>
        <Form key={submissions.length} action={addSubmission.bind(null, projectId)} submit="Add submission"><Fields /></Form></details>}
    </section>
  );
}
