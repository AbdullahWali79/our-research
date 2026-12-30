import Link from "next/link";
import type { Contributor, HistoryEntry, LatestEntry, Project } from "@/lib/projects";
import { STAGES } from "@/lib/stages";

const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
export const historyHref = (project: string, person: string) => {
  const query = new URLSearchParams(Object.entries({ project, person }).filter(([, v]) => v)).toString();
  return query ? `/history?${query}` : "/history";
};

const ZONE = "Asia/Karachi";
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ZONE });
const clock = (d: Date) => d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: ZONE });

/** Everything that happened in any project, newest first under a heading for each day. Today always comes first, even when it is empty. */
export function LatestHistory({ entries }: { entries: LatestEntry[] }) {
  const now = new Date(), today = dayKey(now), yesterday = dayKey(new Date(now.getTime() - 86_400_000));
  const days = [...Map.groupBy(entries, (e) => dayKey(e.created_at))];
  if (days[0]?.[0] !== today) days.unshift([today, []]);
  return days.map(([day, list]) => {
    const date = (list[0]?.created_at ?? now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric", timeZone: ZONE });
    const name = day === today ? "Today" : day === yesterday ? "Yesterday" : "";
    return (
      <section key={day} className={name === "Today" ? "day today" : "day"}>
        <h2>{name || date}{name && <span className="soft small">{date}</span>}</h2>
        {list.length ? <ul className="steps">{list.map((e) => (
          <li key={e.id}><time dateTime={e.created_at.toISOString()}>{clock(e.created_at)}</time><b>{e.name}</b>
            <div><Link href={`/projects/${e.project_id}`}>{e.title}</Link><div>{e.summary}</div>{e.body && <details><summary>Read text</summary><p>{e.body}</p></details>}</div></li>
        ))}</ul> : <p className="soft small">Nothing new yet today.</p>}
      </section>
    );
  });
}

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
