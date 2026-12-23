import type { Project } from "./projects";
import { DONE, STAGE_GROUPS, stageGroup, STUCK_AFTER, WITH_JOURNAL } from "./stages";

/** Open, not waiting for a journal, and nothing happened for a week. lib/reminders.ts alerts the admin by the same rule. */
export const isStuck = (p: Project) => p.quiet_days >= STUCK_AFTER && ![...DONE, ...WITH_JOURNAL, "on_hold"].includes(p.stage);

/** Filters shared by the dashboard and the projects page, so a number and the list behind it always agree. */
export const SHOW: [key: string, label: string][] = [
  ["", "All projects"], ["own", "My projects"], ["shared", "Shared with me"], ["mine", "With me now"], ["late", "Late"], ["soon", "Due in 7 days"], ["stuck", "Stuck"],
  ...STAGE_GROUPS.map((g): [string, string] => [g.label, g.label]),
];

/** The same labels when looking at someone else's projects. */
export const showLabel = (key: string, name?: string) =>
  (name && { own: `Run by ${name}`, shared: `Shared with ${name}`, mine: `With ${name} now` }[key]) || SHOW.find(([k]) => k === key)![1];

export function showProjects(projects: Project[], show: string, holderId: string) {
  const due = (p: Project) => (DONE.includes(p.stage) ? null : p.days_left);
  if (!show) return projects;
  if (show === "own") return projects.filter((p) => p.admin_id === holderId);
  if (show === "shared") return projects.filter((p) => p.shared);
  if (show === "mine") return projects.filter((p) => p.holder_id === holderId);
  if (show === "late") return projects.filter((p) => (due(p) ?? 0) < 0);
  if (show === "soon") return projects.filter((p) => { const d = due(p); return d !== null && d >= 0 && d <= 7; });
  if (show === "stuck") return projects.filter(isStuck);
  return projects.filter((p) => stageGroup(p.stage) === show);
}

export function projectsHref(show: string, personId?: string | null) {
  const query = new URLSearchParams({ ...(show && { show }), ...(personId && { person: personId }) }).toString();
  return query ? `/projects?${query}` : "/projects";
}
