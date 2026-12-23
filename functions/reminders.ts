// Runs every morning (see triggers in neon.ts): reminds the person holding a project, and its admin,
// when the deadline is within 3 days or has passed. Each reminder is recorded once per day.
import { attachDatabasePool } from "@neon/functions";
import { parseTriggerDelivery } from "@neon/functions/triggers";
import { Pool } from "pg";
import { sendMail } from "../lib/mail";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
attachDatabasePool(pool);

export default async function handler(request: Request): Promise<Response> {
  // Neon strips this header from outside callers, so only the trigger gets past here.
  const parsed = await parseTriggerDelivery(request);
  if (!parsed.ok) return new Response(parsed.error, { status: parsed.error === "invalid_body" ? 400 : 401 });

  const { rows } = await pool.query<{ email: string; body: string; project_id: string; verified: boolean }>(`
    WITH today AS (SELECT (now() AT TIME ZONE 'Asia/Karachi')::date AS d),
    due AS (
      SELECT DISTINCT p.id, p.title, p.deadline - today.d AS days, m.id AS member_id, today.d
      FROM projects p CROSS JOIN today JOIN members m ON m.id IN (p.holder_id, p.admin_id) AND m.status = 'active'
      WHERE p.deadline <= today.d + 3 AND p.stage NOT IN ('accepted','published','rejected','cancelled','on_hold')
    ), ins AS (
      INSERT INTO notifications (member_id, project_id, body, dedupe_key)
      SELECT member_id, id,
        CASE WHEN days < 0 THEN format('"%s" is %s day(s) past its deadline', title, -days)
             WHEN days = 0 THEN format('"%s" is due today', title)
             ELSE format('"%s" is due in %s day(s)', title, days) END,
        format('deadline:%s:%s:%s', id, member_id, d)
      FROM due ON CONFLICT (dedupe_key) DO NOTHING
      RETURNING member_id, project_id, body
    )
    SELECT m.email, ins.body, ins.project_id, coalesce(u."emailVerified", false) AS verified
    FROM ins JOIN members m ON m.id = ins.member_id LEFT JOIN neon_auth."user" u ON lower(u.email) = m.email`);

  const sent = await Promise.all(rows.filter((r) => r.verified).map((r) =>
    sendMail(r.email, r.body, [r.body], process.env.APP_URL && `${process.env.APP_URL}/projects/${r.project_id}`)));
  const result = { reminders: rows.length, emailed: sent.filter(Boolean).length };
  console.log("[reminders]", JSON.stringify(result));
  return Response.json(result);
}
