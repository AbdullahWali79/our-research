import type { Metadata } from "next";
import { ChangePassword } from "@/components/auth-forms";
import { requireMember } from "@/lib/members";

export const metadata: Metadata = { title: "Account" };
export default async function Account() {
  const me = await requireMember();
  return <><div className="head"><div><h1>{me.name}</h1><p className="soft">{me.email}, {me.role}</p></div></div><section className="sheet" style={{ maxWidth: 440 }}><h2>Change password</h2><ChangePassword /></section></>;
}
