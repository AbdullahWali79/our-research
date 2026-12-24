"use client";
import { useEffect, useState } from "react";
import type { Stats } from "@/lib/stats";
import { STAGE_GROUPS, STAGES } from "@/lib/stages";
import css from "@/app/landing.module.css";

const EVERY_MS = 20_000;
const MAX_SQUARES = 24;
const keys = (label: string) => Object.keys(STAGE_GROUPS.find((g) => g.label === label)!.stages);
const STEPS = [
  { label: "Planning", about: "Topic, literature and proposal", stages: keys("Planning") },
  { label: "Research", about: "Collecting and analysing data", stages: keys("Research") },
  { label: "Writing", about: "Drafts, revisions and proofreading", stages: keys("Writing") },
  { label: "Journal", about: "Submission and peer review", stages: keys("Journal") },
  { label: "Published", about: "Accepted or in print", stages: ["accepted", "published"] },
];

/** Stage counts that keep themselves current while the page is visible. */
export function Progress({ initial }: { initial: Stats | null }) {
  const [stats, setStats] = useState(initial);
  const [stale, setStale] = useState(!initial);
  useEffect(() => {
    let gone = false;
    const load = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch("/api/stats", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const next = (await res.json()) as Stats;
        if (!gone) { setStats(next); setStale(false); }
      } catch {
        if (!gone) setStale(true);
      }
    };
    const timer = setInterval(load, EVERY_MS);
    document.addEventListener("visibilitychange", load);
    return () => { gone = true; clearInterval(timer); document.removeEventListener("visibilitychange", load); };
  }, []);

  const count = (stages: string[]) => stages.reduce((n, s) => n + (stats?.stages[s] ?? 0), 0);
  const active = STEPS.slice(0, 4).reduce((n, s) => n + count(s.stages), 0);
  return (
    <>
      <div className={css.liveHead}>
        <h2>{stats ? <><span className={css.total}>{active}</span> {active === 1 ? "project" : "projects"} in progress</> : "Projects in progress"}</h2>
        <p className={css.status} data-stale={stale || undefined}>{!stale ? "Live, updates by itself" : stats ? "Reconnecting, showing the last figures" : "Live figures are not available right now"}</p>
      </div>
      <ol className={css.path}>
        {STEPS.map((step) => {
          const n = count(step.stages);
          return (
            <li key={step.label} data-on={n > 0 || undefined}>
              <h3>{step.label}</h3>
              <p className={css.about}>{step.about}</p>
              <p className={css.count}>{stats ? n : "–"}<span className={css.hidden}> {n === 1 ? "project" : "projects"}</span></p>
              {n > 0 && <div className={css.squares} aria-hidden="true">{Array.from({ length: Math.min(n, MAX_SQUARES) }, (_, i) => <i key={i} />)}</div>}
              {n > 0 && <ul>{step.stages.filter((s) => stats?.stages[s]).map((s) => <li key={s}><span>{STAGES[s]}</span><b>{stats!.stages[s]}</b></li>)}</ul>}
            </li>
          );
        })}
      </ol>
    </>
  );
}
