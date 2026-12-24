import Link from "next/link";
import type { Contributor, HistoryEntry, Project } from "@/lib/projects";
import { STAGES } from "@/lib/stages";

const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
export const historyHref = (project: string, person: string) => {
  const query = new URLSearchParams(Object.entries({ project, person }).filter(([, v]) => v)).toString();
  return query ? `/history?${query}` : "/history";
};

/** One project's history, folded to a single line until it is opened. */
export function ProjectHistory({ project, entries, people, personId, open }: { project: Pick<Project, "id" | "title" | "stage">; entries: HistoryEntry[]; people: Contributor[]; personId: string; open: boolean }) {
  const total = people.filter((c) => !personId || c.actor_id === personId).reduce((n, c) => n + c.n, 0);
  return (
    <details className="hist" open={open}>
      <summary><b>{project.title}</b><span className="soft small">{STAGES[project.stage]}, {total} {total === 1 ? "entry" : "entries"}, last {when(entries[0].created_at)}</span></summary>
      <div className="row small" style={{ gap: "4px 16px" }}>
        {people.map((c) => <Link key={c.actor_id} href={historyHref(project.id, c.actor_id)} aria-current={c.actor_id === personId || undefined}>{c.name} ({c.n})</Link>)}
        <Link href={`/projects/${project.id}`}>Open project</Link>
      </div>
      <ul className="steps">
        {entries.map((e) => (
          <li key={e.id}><time dateTime={e.created_at.toISOString()}>{when(e.created_at)}</time><b>{e.name}</b>
            <div>{e.summary}{e.body && <details><summary>Read text</summary><p>{e.body}</p></details>}</div></li>
        ))}
      </ul>
      {total > entries.length && <div className="small" style={{ marginTop: 8 }}>{open ? `Showing the latest ${entries.length} of ${total}. ` : ""}<Link href={historyHref(project.id, personId)}>Show more of this project</Link></div>}
    </details>
  );
}
