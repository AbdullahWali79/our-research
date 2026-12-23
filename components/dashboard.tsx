import Link from "next/link";
import { projectsHref, showLabel, showProjects } from "@/lib/filters";
import type { Activity, Project, Task } from "@/lib/projects";
import { DONE, STAGE_GROUPS } from "@/lib/stages";
import { Due, ProjectList } from "./project-list";

export type GroupPerson = { id: string; name: string; href: string };
type Props = {
  projects: Project[]; activity: Activity[]; tasks: Task[]; holder: { id: string; name: string; role: string };
  /** Set when looking at someone else's dashboard; every link then stays on that person's projects. */
  personId?: string; people?: GroupPerson[];
};

const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });

export function Dashboard({ projects, activity, tasks, holder, personId, people }: Props) {
  const pick = (show: string, id = holder.id) => showProjects(projects, show, id);
  const tiles = ["", "own", "shared", "mine", "late", "soon", "stuck"].filter((key) => key !== "own" || holder.role !== "member"); // members never run projects
  const shared = pick("shared");
  const stages = STAGE_GROUPS.map((g) => {
    const inGroup = pick(g.label);
    const detail = Object.entries(g.stages).map(([key, name]) => [name, inGroup.filter((p) => p.stage === key).length] as const).filter(([, n]) => n);
    return { label: g.label, n: inGroup.length, detail: detail.map(([name, n]) => `${name} ${n}`).join(", ") };
  });
  const most = Math.max(1, ...stages.map((s) => s.n));
  const next = projects.filter((p) => p.deadline && !DONE.includes(p.stage)).slice(0, 5);
  return (
    <>
      <nav className="tiles" aria-label="Project totals">
        {tiles.map((show) => {
          const n = pick(show).length;
          return <Link key={show} className="tile" href={projectsHref(show, personId)}><b className={!n ? "" : show === "late" ? "late" : show === "stuck" ? "soon" : ""}>{n}</b>{showLabel(show, personId && holder.name)}</Link>;
        })}
      </nav>
      <div className="halves">
        <section className="sheet"><h2>Projects by stage</h2>
          {stages.map((s) => (
            <Link key={s.label} className="bar" href={projectsHref(s.label, personId)}>
              <span>{s.label}</span><span className="plot"><i style={{ width: `${(s.n / most) * 100}%` }} /></span><b>{s.n}</b>
              {s.detail && <span className="soft small">{s.detail}</span>}
            </Link>
          ))}
        </section>
        <section className="sheet"><h2>{personId ? `What ${holder.name} did last` : "Latest activity"}</h2>
          {activity.length ? <ul className="list">{activity.map((a) => (
            <li key={a.id}><Link href={`/projects/${a.project_id}`}>{a.title}</Link><div className="small">{a.name} {a.summary} <span className="soft">{when(a.created_at)}</span></div></li>
          ))}</ul> : <p className="soft">Nothing yet.</p>}
        </section>
      </div>
      {shared.length > 0 && <section className="sheet">
        <div className="split" style={{ marginBottom: 14 }}><h2>{showLabel("shared", personId && holder.name)}</h2>{shared.length > 5 && <Link href={projectsHref("shared", personId)}>Show all {shared.length}</Link>}</div>
        <ProjectList projects={shared.slice(0, 5)} empty="" /></section>}
      {tasks.length > 0 && <section className="sheet"><h2>Tasks not done yet ({tasks.length})</h2>
        <ul className="list">{tasks.slice(0, 10).map((t) => (
          <li key={t.project_id + t.member_id} className="person"><div>{t.task}<div className="small"><Link href={`/projects/${t.project_id}`}>{t.title}</Link></div></div>
            <span>{t.name}</span>{t.task_deadline ? <Due date={t.task_deadline} days={t.days_left} /> : <span className="soft">No deadline</span>}</li>
        ))}</ul>{tasks.length > 10 && <p className="soft small" style={{ marginTop: 14 }}>Showing the 10 most urgent.</p>}</section>}
      <section className="sheet"><h2>Next deadlines</h2><ProjectList projects={next} empty="No open project has a deadline." /></section>
      {people && people.length > 0 && (
        <section className="sheet"><h2>Who has what</h2>
          <ul className="list">{people.map((m) => {
            const has = pick("mine", m.id), late = showProjects(has, "late", m.id).length;
            return <li key={m.id} className="split"><Link href={m.href}>{m.name}</Link><span>{has.length} project{has.length === 1 ? "" : "s"}{late > 0 && <span className="late">, {late} late</span>}</span></li>;
          })}</ul>
        </section>
      )}
    </>
  );
}
