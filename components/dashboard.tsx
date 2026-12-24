import Link from "next/link";
import { projectsHref, showLabel, showProjects } from "@/lib/filters";
import type { Activity, Project, Task } from "@/lib/projects";
import { DONE, STAGE_GROUPS, STAGES } from "@/lib/stages";
import { shortDate } from "./project-list";
import { type Tab, Tabs } from "./tabs";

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
  const next = projects.filter((p) => p.deadline && !DONE.includes(p.stage));
  const own = pick("own");
  const all = (show: string) => <Link href={projectsHref(show, personId)}>Open in Projects</Link>;
  const tabs: Tab[] = [
    { key: "next", label: "Deadlines", count: next.length, empty: "No open project has a deadline.", rows: next.map((p) => <ProjectRow key={p.id} p={p} />), more: all("") },
    ...(personId && own.length ? [{ key: "own", label: showLabel("own", holder.name), count: own.length, empty: "", rows: own.map((p) => <ProjectRow key={p.id} p={p} />), more: all("own") }] : []),
    ...(shared.length ? [{ key: "shared", label: showLabel("shared", personId && holder.name), count: shared.length, empty: "", more: all("shared"), rows: shared.map((p) => (
      <ProjectRow key={p.id} p={p} note={`${p.shared_by ? `Shared by ${p.shared_by}${p.shared_at ? `, ${shortDate(p.shared_at)}` : ""}. ` : ""}Responsibility: ${p.task || "not written yet"}`} />)) }] : []),
    ...(tasks.length ? [{ key: "tasks", label: "Open tasks", count: tasks.length, empty: "", rows: tasks.map((t) => (
      <li key={t.project_id + t.member_id}><div className="cut" title={t.task}><Link href={`/projects/${t.project_id}`}>{t.task}</Link><div className="soft small cut">{t.title}</div></div>
        <span className="at cut">{t.name}</span><span className="due">{t.task_deadline ? <DueLine date={t.task_deadline} days={t.days_left} /> : <span className="soft">No deadline</span>}</span></li>)) }] : []),
    { key: "activity", label: personId ? "Last actions" : "Activity", empty: "Nothing yet.", more: <Link href={personId ? `/history?person=${personId}` : "/history"}>Full history</Link>, rows: activity.map((a) => (
      <li key={a.id}><div className="cut" title={a.title}><Link href={`/projects/${a.project_id}`}>{a.title}</Link><div className="small cut" title={a.summary}>{a.name} {a.summary}</div></div><span className="due soft">{when(a.created_at)}</span></li>)) },
    { key: "stages", label: "By stage", empty: "", rows: stages.map((s) => (
      <li key={s.label} className="wide"><Link className="bar" href={projectsHref(s.label, personId)}><span>{s.label}</span><span className="plot"><i style={{ width: `${(s.n / most) * 100}%` }} /></span><b>{s.n}</b>{s.detail && <span className="soft small cut">{s.detail}</span>}</Link></li>)) },
    ...(people?.length ? [{ key: "people", label: "Who has what", empty: "", rows: people.map((m) => {
      const has = pick("mine", m.id), late = showProjects(has, "late", m.id).length;
      return <li key={m.id}><div className="cut"><Link href={m.href}>{m.name}</Link></div><span className="due">{has.length} project{has.length === 1 ? "" : "s"}{late > 0 && <span className="late">, {late} late</span>}</span></li>;
    }) }] : []),
  ];
  return (
    <>
      <nav className="tiles small-tiles" aria-label="Project totals">
        {tiles.map((show) => {
          const n = pick(show).length;
          return <Link key={show} className="tile" href={projectsHref(show, personId)}><b className={!n ? "" : show === "late" ? "late" : show === "stuck" ? "soon" : ""}>{n}</b>{showLabel(show, personId && holder.name)}</Link>;
        })}
      </nav>
      <Tabs label="Project details" tabs={tabs} />
    </>
  );
}

/** A date and how long is left, on one line. */
function DueLine({ date, days: d }: { date: string; days: number | null }) {
  const day = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  if (d === null) return <>{day}</>;
  return <>{day}, <span className={d < 0 ? "late" : d <= 3 ? "soon" : "soft"}>{d < 0 ? `${-d} day${d === -1 ? "" : "s"} late` : d === 0 ? "due today" : `${d} day${d === 1 ? "" : "s"} left`}</span></>;
}

function ProjectRow({ p, note }: { p: Project; note?: string }) {
  return (
    <li><div className="cut" title={p.title}><Link href={`/projects/${p.id}`}>{p.title}</Link>{note && <div className="soft small cut" title={note}>{note}</div>}</div>
      <span className="at cut" title={`${p.handover_from ? "Not accepted yet. " : ""}${STAGES[p.stage]}, with ${p.holder_name}`}>{p.handover_from && <span className="soon">Not accepted: </span>}{STAGES[p.stage]}<span className="soft">, with {p.holder_name}</span></span>
      <span className="due">{p.deadline ? <DueLine date={p.deadline} days={DONE.includes(p.stage) ? null : p.days_left} /> : <span className="soft">No deadline</span>}</span></li>
  );
}
