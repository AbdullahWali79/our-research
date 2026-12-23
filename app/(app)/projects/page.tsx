import type { Metadata } from "next";
import Link from "next/link";
import { ProjectFilterBar } from "@/components/filter-bar";
import { LiveScope } from "@/components/live-server";
import { ProjectList } from "@/components/project-list";
import { filterProjects, param, type Params, projectsHref, readProjectFilter, SHOW, showLabel, showProjects } from "@/lib/filters";
import { q } from "@/lib/db";
import { requireMember } from "@/lib/members";
import { isUuid, listProjects } from "@/lib/projects";

export const metadata: Metadata = { title: "Projects" };

export default async function Projects({ searchParams }: { searchParams: Promise<Params> }) {
  const me = await requireMember();
  const params = await searchParams;
  const show = param(params, "show"), person = param(params, "person");
  const personId = isUuid(person) && person !== me.id ? person : null;
  const all = await listProjects(me, personId);
  const [who] = personId && all.length ? await q<{ name: string; role: string }>("SELECT name, role FROM members WHERE id = $1", [personId]) : [];
  const holder = personId ?? me.id;
  const filter = readProjectFilter(params, all), matching = filterProjects(all, filter);
  const shown = showProjects(matching, show, holder);
  const runs = (personId ? who?.role : me.role) !== "member"; // members never run projects
  const tabs = SHOW.filter(([key]) => key !== "own" || runs)
    .map(([key]) => [key, showLabel(key, personId ? who?.name ?? "them" : undefined), showProjects(matching, key, holder).length] as const);
  return (
    <>
      <div className="head"><div><h1>{personId ? `Projects: ${who?.name ?? "this person"}` : "Projects"}</h1>{personId && <Link href="/projects">Show all projects</Link>}</div>{me.role !== "member" && <Link className="btn" href="/projects/new">Start a project</Link>}</div>
      {all.length > 0 && <ProjectFilterBar projects={all} filter={filter} keep={{ show, person: personId ?? "" }} clearHref={projectsHref(show, personId)} />}
      <nav className="row" aria-label="Filter projects" style={{ marginBottom: 16 }}>
        {tabs.map(([key, label, n]) => <Link key={label} className={show === key ? "btn sm" : "btn sm plain"} href={projectsHref(key, personId, filter)}>{label} ({n})</Link>)}
      </nav>
      <section className="sheet"><ProjectList projects={shown} empty={all.length ? "No projects match this filter." : me.role === "member" ? "You are not in any project yet. An admin will add you." : "No projects yet. Start the first one."} /></section>
      <LiveScope me={me} scope="projects" />
    </>
  );
}
