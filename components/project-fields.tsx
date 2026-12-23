import type { Project } from "@/lib/projects";

type Person = { id: string; name: string; email: string };
export function ProjectFields({ people, project, team = [] }: { people: Person[]; project?: Project; team?: string[] }) {
  return (
    <>
      <label>Title<input name="title" required maxLength={300} defaultValue={project?.title} /></label>
      <div className="two">
        <label>Deadline<input name="deadline" type="date" defaultValue={project?.deadline ?? ""} /></label>
        <label>Project link<input name="url" type="url" placeholder="https://" defaultValue={project?.url ?? ""} /></label>
      </div>
      <label>Description<textarea name="description" maxLength={10000} defaultValue={project?.description} /></label>
      <div className="field">Team<div className="checks">
        {people.map((m) => <label key={m.id}><input type="checkbox" name="members" value={m.id} defaultChecked={team.includes(m.id)} />{m.name} <span className="soft small">{m.email}</span></label>)}
        {!people.length && <span className="soft">Nobody else is active yet. Add people first.</span>}
      </div></div>
    </>
  );
}
