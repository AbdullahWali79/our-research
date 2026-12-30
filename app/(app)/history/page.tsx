import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/filter-bar";
import { LatestHistory, ProjectHistory } from "@/components/history";
import { LiveScope } from "@/components/live-server";
import { matches, param, type Params } from "@/lib/filters";
import { personLabel } from "@/lib/label";
import { requireMember } from "@/lib/members";
import { countToday, type HistoryEntry, listContributors, listHistory, listLatest, listProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "History" };
const EACH = 20, ONE = 500, LATEST = 100;

/** What happened lately across all projects, or each project's own history. Members see the projects they are in; the superadmin sees all. */
export default async function History({ searchParams }: { searchParams: Promise<Params> }) {
  const me = await requireMember();
  const params = await searchParams;
  const [projects, contributors] = await Promise.all([listProjects(me), listContributors(me)]);
  const people = [...new Map(contributors.map((c) => [c.actor_id, c])).values()].sort((a, b) => a.name.localeCompare(b.name));
  // A project or person the viewer can't see is ignored, so the bar always shows what is applied.
  const projectId = projects.find((p) => p.id === param(params, "project"))?.id ?? "";
  const personId = people.find((c) => c.actor_id === param(params, "person"))?.actor_id ?? "";
  const search = param(params, "q");
  // Links to one project open its own history; everything else starts with the newest changes.
  const asked = param(params, "view");
  const view = asked === "latest" || asked === "projects" ? asked : projectId ? "projects" : "latest";
  const [today, latest, history] = await Promise.all([
    countToday(me, projectId || null, personId || null, search),
    view === "latest" ? listLatest(me, projectId || null, personId || null, search, LATEST) : [],
    view === "projects" ? listHistory(me, projectId || null, personId || null, projectId ? ONE : EACH) : [],
  ]);
  const tabHref = (to: string) => `/history?${new URLSearchParams(Object.entries({ view: to, q: search, project: projectId, person: personId }).filter(([, v]) => v))}`;
  const filtered = !!(search || projectId || personId);
  const entries = Map.groupBy(history, (e: HistoryEntry) => e.project_id);
  const shown = projects.filter((p) => entries.has(p.id) && matches(search, p.title))
    .sort((a, b) => entries.get(b.id)![0].created_at.getTime() - entries.get(a.id)![0].created_at.getTime());
  return (
    <>
      <div className="head"><h1>History</h1></div>
      {projects.length > 0 && <FilterBar action="/history" search={search} hint="Project title" keep={{ view }} clearHref={`/history?view=${view}`} selects={[
        { name: "project", label: "Project", any: "All projects", value: projectId, options: projects.map((p) => [p.id, p.title]) },
        { name: "person", label: "Done by", any: "Anyone", value: personId, options: people.map((c) => [c.actor_id, personLabel(c, people)]) },
      ]} />}
      <nav className="views" aria-label="History view">
        <Link href={tabHref("latest")} aria-current={view === "latest" ? "page" : undefined}>Latest{today > 0 && <span className="fresh">{today} today</span>}</Link>
        <Link href={tabHref("projects")} aria-current={view === "projects" ? "page" : undefined}>By project</Link>
      </nav>
      {view === "latest" && <section className="sheet">{latest.length || (projects.length && !filtered) ? <>
        <LatestHistory entries={latest} />
        {latest.length === LATEST && <p className="soft small day">Showing the latest {LATEST} entries. Older ones are under <Link href={tabHref("projects")}>By project</Link>.</p>}
      </> : <p className="soft">{projects.length ? "Nothing in the history matches this filter." : "You are not in any project yet."}</p>}</section>}
      {view === "projects" && <section className="sheet">{shown.length ? <ul className="list">{shown.map((p) => (
        <li key={`${p.id}${projectId}${personId}`}><ProjectHistory project={p} entries={entries.get(p.id)!} people={contributors.filter((c) => c.project_id === p.id)} personId={personId} open={shown.length === 1} /></li>
      ))}</ul> : <p className="soft">{projects.length ? "Nothing in the history matches this filter." : "You are not in any project yet."}</p>}</section>}
      <LiveScope me={me} scope="projects" />
    </>
  );
}
