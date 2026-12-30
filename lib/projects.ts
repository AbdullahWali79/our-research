import "server-only";
import { q, type Tx } from "./db";
import type { Member } from "./members";
import { DONE } from "./stages";

export type Project = {
  id: string; title: string; description: string; url: string | null; deadline: string | null; stage: string;
  admin_id: string; holder_id: string; admin_name: string; holder_name: string; days_left: number | null; updated_at: Date;
  /** Days since anything happened, and who handed it over while the holder has not accepted yet. */
  quiet_days: number; handover_from: string | null;
  /** Filled by listProjects for the person asked about: whether it was shared with them, by whom, and their task. */
  shared?: boolean; shared_by?: string | null; shared_at?: Date | null; task?: string | null;
};

// Single definition of who may see a project: superadmin, its admin, or someone added to it.
const VISIBLE = `(me.role = 'superadmin' OR p.admin_id = me.id
  OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.member_id = me.id))`;
const select = (columns = "", joins = "") => `SELECT p.*, a.name AS admin_name, h.name AS holder_name,
    p.deadline - (now() AT TIME ZONE 'Asia/Karachi')::date AS days_left,
    (now() AT TIME ZONE 'Asia/Karachi')::date - (p.updated_at AT TIME ZONE 'Asia/Karachi')::date AS quiet_days${columns}
  FROM projects p ${joins} JOIN members me ON me.id = $1 AND me.status = 'active'
  JOIN members a ON a.id = p.admin_id JOIN members h ON h.id = p.holder_id WHERE ${VISIBLE}`;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

/** Projects `me` may see; with `personId`, only those that person runs, holds or is in the team of. */
export const listProjects = (me: Member, personId: string | null = null) =>
  q<Project>(`${select(", s.member_id IS NOT NULL AND s.member_id <> p.admin_id AS shared, sharer.name AS shared_by, s.added_at AS shared_at, s.task",
    `LEFT JOIN project_members s ON s.project_id = p.id AND s.member_id = coalesce($2::uuid, $1)
     LEFT JOIN members sharer ON sharer.id = s.added_by`)} AND ($2::uuid IS NULL OR p.admin_id = $2 OR p.holder_id = $2
    OR EXISTS (SELECT 1 FROM project_members t WHERE t.project_id = p.id AND t.member_id = $2))
    ORDER BY p.deadline NULLS LAST, p.updated_at DESC`, [me.id, personId]);

export type Activity = { id: string; project_id: string; title: string; name: string; summary: string; created_at: Date };
/** Latest history across the projects `me` may see; with `actorId`, only what that person did. */
export const listActivity = (me: Member, actorId: string | null = null) =>
  q<Activity>(`SELECT a.id, p.id AS project_id, p.title, actor.name, a.summary, a.created_at
    FROM activity a JOIN projects p ON p.id = a.project_id JOIN members actor ON actor.id = a.actor_id
    JOIN members me ON me.id = $1 AND me.status = 'active'
    WHERE ${VISIBLE} AND ($2::uuid IS NULL OR a.actor_id = $2) ORDER BY a.created_at DESC LIMIT 8`, [me.id, actorId]);

export type HistoryEntry = { id: string; project_id: string; actor_id: string; name: string; summary: string; body: string; created_at: Date };
/** The newest `perProject` entries of each project `me` may see, optionally for one project or one person. */
export const listHistory = (me: Member, projectId: string | null, actorId: string | null, perProject: number) =>
  q<HistoryEntry>(`SELECT id, project_id, actor_id, name, summary, body, created_at FROM (
      SELECT a.id, a.project_id, a.actor_id, actor.name, a.summary, a.body, a.created_at,
        row_number() OVER (PARTITION BY a.project_id ORDER BY a.created_at DESC, a.id) AS nth
      FROM activity a JOIN projects p ON p.id = a.project_id JOIN members actor ON actor.id = a.actor_id
      JOIN members me ON me.id = $1 AND me.status = 'active'
      WHERE ${VISIBLE} AND ($2::uuid IS NULL OR a.project_id = $2) AND ($3::uuid IS NULL OR a.actor_id = $3)) h
    WHERE nth <= $4 ORDER BY created_at DESC, id`, [me.id, projectId, actorId, perProject]);

export type LatestEntry = HistoryEntry & { title: string };
// Shared by the feed and its count, so the number on the tab always agrees with the list. $2 project, $3 person, $4 words in the title.
const FEED = `FROM activity a JOIN projects p ON p.id = a.project_id JOIN members actor ON actor.id = a.actor_id
    JOIN members me ON me.id = $1 AND me.status = 'active'
    WHERE ${VISIBLE} AND ($2::uuid IS NULL OR a.project_id = $2) AND ($3::uuid IS NULL OR a.actor_id = $3)
      AND strpos(lower(p.title), lower($4::text)) > 0`;
/** The newest entries across all projects `me` may see, in one list. */
export const listLatest = (me: Member, projectId: string | null, actorId: string | null, search: string, limit: number) =>
  q<LatestEntry>(`SELECT a.id, a.project_id, p.title, a.actor_id, actor.name, a.summary, a.body, a.created_at
    ${FEED} ORDER BY a.created_at DESC, a.id LIMIT $5`, [me.id, projectId, actorId, search, limit]);
export const countToday = async (me: Member, projectId: string | null, actorId: string | null, search: string) =>
  (await q<{ n: number }>(`SELECT count(*)::int AS n ${FEED}
      AND a.created_at >= date_trunc('day', now() AT TIME ZONE 'Asia/Karachi') AT TIME ZONE 'Asia/Karachi'`, [me.id, projectId, actorId, search]))[0].n;

export type Contributor = { project_id: string; actor_id: string; name: string; email: string; n: number };
/** How many history entries each person has in each project `me` may see, busiest first. */
export const listContributors = (me: Member) =>
  q<Contributor>(`SELECT a.project_id, a.actor_id, actor.name, actor.email, count(*)::int AS n
    FROM activity a JOIN projects p ON p.id = a.project_id JOIN members actor ON actor.id = a.actor_id
    JOIN members me ON me.id = $1 AND me.status = 'active'
    WHERE ${VISIBLE} GROUP BY a.project_id, a.actor_id, actor.name, actor.email ORDER BY n DESC, actor.name`, [me.id]);

export type Task = { project_id: string; title: string; member_id: string; name: string; task: string; task_deadline: string | null; days_left: number | null };
/** Tasks not done yet in open projects `me` may see; with `personId`, only that person's. */
export const listOpenTasks = (me: Member, personId: string | null = null) =>
  q<Task>(`SELECT p.id AS project_id, p.title, t.member_id, m.name, t.task, t.task_deadline,
      t.task_deadline - (now() AT TIME ZONE 'Asia/Karachi')::date AS days_left
    FROM project_members t JOIN projects p ON p.id = t.project_id JOIN members m ON m.id = t.member_id
    JOIN members me ON me.id = $1 AND me.status = 'active'
    WHERE ${VISIBLE} AND t.task <> '' AND t.task_done_at IS NULL AND p.stage <> ALL($3::text[])
      AND ($2::uuid IS NULL OR t.member_id = $2)
    ORDER BY t.task_deadline NULLS LAST, p.title, m.name`, [me.id, personId, [...DONE, "on_hold"]]);

export async function getProject(me: Member, id: string) {
  if (!isUuid(id)) return null;
  return (await q<Project>(`${select()} AND p.id = $2`, [me.id, id]))[0] ?? null;
}

/** Makes `team` the project's team. People already in it keep who shared it with them and when; a reworded task is open again. */
export async function saveTeam(t: Tx, projectId: string, sharedBy: string, team: { id: string; task: string; due: string | null }[]) {
  const ids = team.map((m) => m.id);
  await t("DELETE FROM project_members WHERE project_id = $1 AND member_id <> ALL($2::uuid[])", [projectId, ids]);
  await t(`INSERT INTO project_members (project_id, member_id, added_by, task, task_deadline)
    SELECT $1, x.id, $2, x.task, x.due FROM unnest($3::uuid[], $4::text[], $5::date[]) AS x(id, task, due)
    ON CONFLICT (project_id, member_id) DO UPDATE SET task = excluded.task, task_deadline = excluded.task_deadline,
      task_done_at = CASE WHEN project_members.task = excluded.task THEN project_members.task_done_at END`,
    [projectId, sharedBy, ids, team.map((m) => m.task), team.map((m) => m.due)]);
}

export const canManage = (me: Member, p: Project) => me.role === "superadmin" || p.admin_id === me.id;
/** The holder works on it only after accepting the handover. */
export const canProgress = (me: Member, p: Project) => canManage(me, p) || (p.holder_id === me.id && !p.handover_from);
/** Whoever handed it over can still correct the link until the new holder accepts. */
export const canEditLink = (me: Member, p: Project) => canProgress(me, p) || p.handover_from === me.id;

// Live queries only carry ids and timestamps; a change makes the page re-read through the checks above.
export const liveProjects = {
  text: `SELECT p.id::text AS id, extract(epoch FROM p.updated_at)::text AS version FROM projects p JOIN members me ON me.id = $1::uuid AND me.status = 'active' WHERE ${VISIBLE}`,
};
export const liveProject = { text: `${liveProjects.text} AND p.id = $2::uuid` };
