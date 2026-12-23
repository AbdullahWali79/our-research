import "server-only";
import { q, type Tx } from "./db";
import type { Member } from "./members";

export type Project = {
  id: string; title: string; description: string; url: string | null; deadline: string | null; stage: string;
  admin_id: string; holder_id: string; admin_name: string; holder_name: string; days_left: number | null; updated_at: Date;
  /** Filled by listProjects for the person asked about: whether it was shared with them, by whom, and their task. */
  shared?: boolean; shared_by?: string | null; shared_at?: Date | null; task?: string | null;
};

// Single definition of who may see a project: superadmin, its admin, or someone added to it.
const VISIBLE = `(me.role = 'superadmin' OR p.admin_id = me.id
  OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_id = p.id AND pm.member_id = me.id))`;
const select = (columns = "", joins = "") => `SELECT p.*, a.name AS admin_name, h.name AS holder_name,
    p.deadline - (now() AT TIME ZONE 'Asia/Karachi')::date AS days_left${columns}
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

export async function getProject(me: Member, id: string) {
  if (!isUuid(id)) return null;
  return (await q<Project>(`${select()} AND p.id = $2`, [me.id, id]))[0] ?? null;
}

/** Makes `team` the project's team. People already in it keep who shared it with them and when. */
export async function saveTeam(t: Tx, projectId: string, sharedBy: string, team: { id: string; task: string }[]) {
  const ids = team.map((m) => m.id);
  await t("DELETE FROM project_members WHERE project_id = $1 AND member_id <> ALL($2::uuid[])", [projectId, ids]);
  await t(`INSERT INTO project_members (project_id, member_id, added_by, task)
    SELECT $1, x.id, $2, x.task FROM unnest($3::uuid[], $4::text[]) AS x(id, task)
    ON CONFLICT (project_id, member_id) DO UPDATE SET task = excluded.task`, [projectId, sharedBy, ids, team.map((m) => m.task)]);
}

export const canManage = (me: Member, p: Project) => me.role === "superadmin" || p.admin_id === me.id;
export const canProgress = (me: Member, p: Project) => canManage(me, p) || p.holder_id === me.id;

// Live queries only carry ids and timestamps; a change makes the page re-read through the checks above.
export const liveProjects = {
  text: `SELECT p.id::text AS id, extract(epoch FROM p.updated_at)::text AS version FROM projects p JOIN members me ON me.id = $1::uuid AND me.status = 'active' WHERE ${VISIBLE}`,
};
export const liveProject = { text: `${liveProjects.text} AND p.id = $2::uuid` };
