import type { Metadata } from "next";
import Link from "next/link";
import { LiveScope } from "@/components/live-server";
import { ProjectList } from "@/components/project-list";
import { requireMember } from "@/lib/members";
import { listProjects } from "@/lib/projects";
import { STAGE_GROUPS, stageGroup } from "@/lib/stages";

export const metadata: Metadata = { title: "Projects" };

export default async function Projects({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const me = await requireMember();
  const { show } = await searchParams;
  const all = await listProjects(me);
  const mine = all.filter((p) => p.holder_id === me.id);
  const shown = show === "mine" ? mine : show ? all.filter((p) => stageGroup(p.stage) === show) : all;
  const tabs = [["", "All", all.length], ["mine", "With me", mine.length], ...STAGE_GROUPS.map((g) => [g.label, g.label, all.filter((p) => stageGroup(p.stage) === g.label).length])] as [string, string, number][];
  return (
    <>
      <div className="head"><h1>Projects</h1>{me.role !== "member" && <Link className="btn" href="/projects/new">Start a project</Link>}</div>
      <nav className="row" aria-label="Filter projects" style={{ marginBottom: 16 }}>
        {tabs.map(([key, label, n]) => <Link key={label} className={(show ?? "") === key ? "btn sm" : "btn sm plain"} href={key ? `/projects?show=${key}` : "/projects"}>{label} ({n})</Link>)}
      </nav>
      <section className="sheet"><ProjectList projects={shown} empty={all.length ? "No projects match this filter." : me.role === "member" ? "You are not in any project yet. An admin will add you." : "No projects yet. Start the first one."} /></section>
      <LiveScope me={me} scope="projects" />
    </>
  );
}
