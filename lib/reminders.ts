import { DONE, WITH_JOURNAL } from "./stages";

/**
 * Records today's reminders and returns the new ones. Safe to run repeatedly: dedupe_key allows each once.
 * - Deadlines (project: holder and admin; task: its member): daily from 3 days before until 3 days after, then weekly.
 * - Stuck projects (admin): once after 7 days without an update and once more after 14.
 */
export const REMINDERS = {
  params: [[...DONE, "on_hold"], WITH_JOURNAL],
  text: `
    WITH today AS (SELECT (now() AT TIME ZONE 'Asia/Karachi')::date AS d),
    open AS (
      SELECT p.id, p.title, p.deadline, p.stage, p.holder_id, p.admin_id, p.updated_at, today.d,
        today.d - (p.updated_at AT TIME ZONE 'Asia/Karachi')::date AS quiet
      FROM projects p CROSS JOIN today WHERE p.stage <> ALL($1::text[])
    ), due AS (
      SELECT DISTINCT 'deadline' AS kind, p.id, m.id AS member_id, format('"%s"', p.title) AS label, p.deadline, p.deadline - p.d AS days
      FROM open p JOIN members m ON m.id IN (p.holder_id, p.admin_id) WHERE p.deadline <= p.d + 3
      UNION ALL
      SELECT 'task', p.id, t.member_id, format('Your task in "%s"', p.title), t.task_deadline, t.task_deadline - p.d
      FROM open p JOIN project_members t ON t.project_id = p.id
      WHERE t.task <> '' AND t.task_done_at IS NULL AND t.task_deadline <= p.d + 3
    ), wanted AS (
      SELECT member_id, id,
        CASE WHEN days < 0 THEN format('%s is %s day(s) past its deadline', label, -days)
             WHEN days = 0 THEN format('%s is due today', label)
             ELSE format('%s is due in %s day(s)', label, days) END AS body,
        format('%s:%s:%s:%s:%s', kind, id, member_id, deadline,
          CASE WHEN days >= -3 THEN 'day' || days ELSE 'week' || (-days - 3) / 7 END) AS key
      FROM due WHERE days >= -3 OR days <= -10
      UNION ALL
      SELECT admin_id, id, format('"%s" is stuck: no update for %s days', title, quiet),
        format('stuck:%s:%s:%s:%s', id, admin_id, extract(epoch FROM updated_at), CASE WHEN quiet >= 14 THEN 14 ELSE 7 END)
      FROM open WHERE quiet >= 7 AND stage <> ALL($2::text[])
    ), ins AS (
      INSERT INTO notifications (member_id, project_id, body, dedupe_key)
      SELECT w.member_id, w.id, w.body, w.key FROM wanted w JOIN members m ON m.id = w.member_id AND m.status = 'active'
      ON CONFLICT (dedupe_key) DO NOTHING
      RETURNING member_id, project_id, body
    )
    SELECT m.email, ins.body, ins.project_id, coalesce(u."emailVerified", false) AS verified
    FROM ins JOIN members m ON m.id = ins.member_id LEFT JOIN neon_auth."user" u ON lower(u.email) = m.email`,
};
