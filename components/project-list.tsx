import Link from "next/link";
import type { Project } from "@/lib/projects";
import { isStuck } from "@/lib/filters";
import { DONE, STAGE_GROUPS, STAGES, stageGroup } from "@/lib/stages";

export function Deadline({ p }: { p: Project }) {
  if (!p.deadline) return <span className="soft">No deadline</span>;
  return <Due date={p.deadline} days={DONE.includes(p.stage) ? null : p.days_left} />;
}

/** A date with how long is left; without `days`, only the date. */
export function Due({ date: iso, days: d }: { date: string; days: number | null }) {
  const date = new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  if (d === null) return <span>{date}</span>;
  const left = d < 0 ? `${-d} day${d === -1 ? "" : "s"} late` : d === 0 ? "due today" : `${d} day${d === 1 ? "" : "s"} left`;
  return <span>{date}<br /><span className={d < 0 ? "late small" : d <= 3 ? "soon small" : "soft small"}>{left}</span></span>;
}

export const shortDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });

export function Track({ stage }: { stage: string }) {
  const at = STAGE_GROUPS.findIndex((g) => g.label === stageGroup(stage));
  return <div className={["on_hold", "rejected", "cancelled"].includes(stage) ? "track stopped" : "track"} aria-hidden>{STAGE_GROUPS.map((g, i) => <i key={g.label} className={i <= at ? "on" : ""} />)}</div>;
}

export function ProjectList({ projects, empty }: { projects: Project[]; empty: string }) {
  if (!projects.length) return <p className="soft">{empty}</p>;
  return (
    <ul className="list">
      {projects.map((p) => (
        <li key={p.id} className="proj">
          <div><Link href={`/projects/${p.id}`}>{p.title}</Link><div className="soft small">Admin: {p.admin_name}</div>
            {p.shared && <div className="small">
              {p.shared_by && <div>Shared by <b>{p.shared_by}</b>{p.shared_at && <span className="soft">, {shortDate(p.shared_at)}</span>}</div>}
              <div>Responsibility: {p.task || <span className="soft">not written yet</span>}</div>
            </div>}
          </div>
          <div>{STAGES[p.stage]}<Track stage={p.stage} />{isStuck(p) && <div className="soon small">Stuck: no update for {p.quiet_days} days</div>}</div>
          <div><span className="soft small">With </span>{p.holder_name}{p.handover_from && <div className="soon small">Not accepted yet</div>}</div>
          <Deadline p={p} />
        </li>
      ))}
    </ul>
  );
}
