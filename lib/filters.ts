import type { Project } from "./projects";
import { DONE, STAGE_GROUPS, STAGES, stageGroup, STUCK_AFTER, WITH_JOURNAL } from "./stages";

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

export type Params = Record<string, string | string[] | undefined>;
/** One value from the page address, which may repeat a name or leave it out. */
export const param = (params: Params, name: string) => { const v = params[name]; return ((Array.isArray(v) ? v[0] : v) ?? "").trim(); };
export const matches = (search: string, ...texts: string[]) => texts.some((t) => t.toLowerCase().includes(search.toLowerCase()));

export type ProjectFilter = { q: string; stage: string; holder: string; admin: string };
export const NO_FILTER: ProjectFilter = { q: "", stage: "", holder: "", admin: "" };

/** Everyone who holds or runs one of these projects, by name. */
export function projectPeople(projects: Project[]) {
  const byName = (pairs: [string, string][]) => [...new Map(pairs)].sort((a, b) => a[1].localeCompare(b[1]));
  return { holders: byName(projects.map((p) => [p.holder_id, p.holder_name])), admins: byName(projects.map((p) => [p.admin_id, p.admin_name])) };
}

/** Reads the filter bar's choices; a value the bar does not offer is ignored, so the bar always shows what is applied. */
export function readProjectFilter(params: Params, projects: Project[]): ProjectFilter {
  const { holders, admins } = projectPeople(projects);
  const known = (name: string, ids: string[]) => { const v = param(params, name); return ids.includes(v) ? v : ""; };
  return { q: param(params, "q"), stage: known("stage", Object.keys(STAGES)), holder: known("holder", holders.map(([id]) => id)), admin: known("admin", admins.map(([id]) => id)) };
}

export const filterProjects = (projects: Project[], f: ProjectFilter) => projects.filter((p) =>
  (!f.stage || p.stage === f.stage) && (!f.holder || p.holder_id === f.holder) && (!f.admin || p.admin_id === f.admin)
  && matches(f.q, p.title, p.description, p.holder_name, p.admin_name));

export function projectsHref(show: string, personId?: string | null, filter: ProjectFilter = NO_FILTER) {
  const query = new URLSearchParams(Object.entries({ show, person: personId ?? "", ...filter }).filter(([, v]) => v)).toString();
  return query ? `/projects?${query}` : "/projects";
}
