import type { Project } from "@/lib/projects";

type Person = { id: string; name: string; email: string };
export function ProjectFields({ people, project, tasks = {} }: { people: Person[]; project?: Project; /** Current team: member id to responsibility. */ tasks?: Record<string, { task: string; due: string | null }> }) {
  return (
    <>
      <label>Title<input name="title" required maxLength={300} defaultValue={project?.title} /></label>
      <div className="two">
        <label>Deadline<input name="deadline" type="date" defaultValue={project?.deadline ?? ""} /></label>
        <label>Project link<input name="url" type="url" placeholder="https://" defaultValue={project?.url ?? ""} /></label>
      </div>
      <label>Description<textarea name="description" maxLength={10000} defaultValue={project?.description} /></label>
      <div className="field">Share with<small className="soft" style={{ fontWeight: 400 }}>Tick a person, then write what they are responsible for and by when.</small><div className="checks">
        {people.map((m) => <div key={m.id} className="pick"><label><input type="checkbox" name="members" value={m.id} defaultChecked={m.id in tasks} />{m.name} <span className="soft small">{m.email}</span></label>
          <div className="duty"><input name={`task-${m.id}`} aria-label={`Responsibility of ${m.name}`} placeholder="Responsibility, for example: data analysis" maxLength={500} defaultValue={tasks[m.id]?.task} />
            <input name={`due-${m.id}`} type="date" aria-label={`Task deadline of ${m.name}`} defaultValue={tasks[m.id]?.due ?? ""} /></div></div>)}
        {!people.length && <span className="soft">Nobody else is active yet. Add people first.</span>}
      </div></div>
    </>
  );
}
