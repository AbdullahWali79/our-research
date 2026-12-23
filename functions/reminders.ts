// Runs every morning (see triggers in neon.ts). Who is reminded of what, and how often, is in lib/reminders.ts.
import { attachDatabasePool } from "@neon/functions";
import { parseTriggerDelivery } from "@neon/functions/triggers";
import { Pool } from "pg";
import { sendMail } from "../lib/mail";
import { REMINDERS } from "../lib/reminders";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
attachDatabasePool(pool);

export default async function handler(request: Request): Promise<Response> {
  // Neon strips this header from outside callers, so only the trigger gets past here.
  const parsed = await parseTriggerDelivery(request);
  if (!parsed.ok) return new Response(parsed.error, { status: parsed.error === "invalid_body" ? 400 : 401 });

  const { rows } = await pool.query<{ email: string; body: string; project_id: string; verified: boolean }>(REMINDERS.text, REMINDERS.params);

  const sent = await Promise.all(rows.filter((r) => r.verified).map((r) =>
    sendMail(r.email, r.body, [r.body], process.env.APP_URL && `${process.env.APP_URL}/projects/${r.project_id}`)));
  const result = { reminders: rows.length, emailed: sent.filter(Boolean).length };
  console.log("[reminders]", JSON.stringify(result));
  return Response.json(result);
}
