import type { Project } from "./projects";
import { DONE, STAGE_GROUPS, stageGroup } from "./stages";

/** Filters shared by the dashboard and the projects page, so a number and the list behind it always agree. */
export const SHOW: [key: string, label: string][] = [
  ["", "All"], ["mine", "With me"], ["late", "Late"], ["soon", "Due in 7 days"],
  ...STAGE_GROUPS.map((g): [string, string] => [g.label, g.label]),
];

export function showProjects(projects: Project[], show: string, holderId: string) {
  const due = (p: Project) => (DONE.includes(p.stage) ? null : p.days_left);
  if (!show) return projects;
  if (show === "mine") return projects.filter((p) => p.holder_id === holderId);
  if (show === "late") return projects.filter((p) => (due(p) ?? 0) < 0);
  if (show === "soon") return projects.filter((p) => { const d = due(p); return d !== null && d >= 0 && d <= 7; });
  return projects.filter((p) => stageGroup(p.stage) === show);
}

export function projectsHref(show: string, personId?: string | null) {
  const query = new URLSearchParams({ ...(show && { show }), ...(personId && { person: personId }) }).toString();
  return query ? `/projects?${query}` : "/projects";
}
