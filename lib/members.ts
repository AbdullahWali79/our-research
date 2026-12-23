import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "./auth";
import { q } from "./db";
import { notify } from "./notify";

export type Role = "superadmin" | "admin" | "member";
export type Member = { id: string; email: string; name: string; role: Role; status: string };

/** The member behind the session. Role and status always come from the database, never the cookie. */
export const currentMember = cache(async (): Promise<Member | null> => {
  const { data } = await getAuth().getSession();
  const user = data?.user;
  if (!user?.emailVerified) return null;
  const email = user.email.toLowerCase();
  const find = () => q<Member>("SELECT id, email, name, role, status FROM members WHERE email = $1", [email]);
  const [member] = await find();
  if (member) return member;
  // First sign-in with a verified email becomes a join request.
  const [created] = await q<Member>(
    `INSERT INTO members (email, name) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING
     RETURNING id, email, name, role, status`, [email, user.name || email]);
  if (!created) return (await find())[0] ?? null;
  const approvers = await q<{ id: string }>("SELECT id FROM members WHERE role IN ('superadmin','admin') AND status = 'active'");
  await notify(approvers.map((a) => a.id), `${created.name} (${email}) asked to join`, { path: "/people" });
  return created;
});

export async function requireMember(roles?: Role[]): Promise<Member> {
  const member = await currentMember();
  if (!member) redirect("/auth/sign-in");
  if (member.status !== "active") redirect("/pending");
  if (roles && !roles.includes(member.role)) redirect("/projects");
  return member;
}
