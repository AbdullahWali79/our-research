import "server-only";
import { siteUrl } from "./site";
import { after } from "next/server";
import { q } from "./db";
import { sendMail } from "./mail";

/** In-app notification for everyone listed, plus email to those whose address is verified. */
export async function notify(memberIds: string[], body: string, opts: { projectId?: string; path: string; note?: string }) {
  if (!memberIds.length) return;
  const people = await q<{ email: string; verified: boolean }>(
    `WITH target AS (SELECT id, email FROM members WHERE id = ANY($1::uuid[]) AND status = 'active'),
     ins AS (INSERT INTO notifications (member_id, project_id, body) SELECT id, $2, $3 FROM target)
     SELECT t.email, coalesce(u."emailVerified", false) AS verified
     FROM target t LEFT JOIN neon_auth."user" u ON lower(u.email) = t.email`,
    [[...new Set(memberIds)], opts.projectId ?? null, body]);
  after(async () => {
    const link = `${siteUrl()}${opts.path}`;
    await Promise.all(people.filter((p) => p.verified)
      .map((p) => sendMail(p.email, body, opts.note ? [body, opts.note] : [body], link)));
  });
}
