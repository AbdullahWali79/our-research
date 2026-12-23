import { redirect } from "next/navigation";
import { SignOut } from "@/components/nav";
import { currentMember } from "@/lib/members";

// Needs the session and runtime secrets, so never prerender it during the build.
export const dynamic = "force-dynamic";

export default async function Pending() {
  const me = await currentMember();
  if (!me) redirect("/auth/sign-in");
  if (me.status === "active") redirect("/dashboard");
  const [title, body] = me.status === "pending"
    ? ["Waiting for approval", "An admin has your request. Reload this page after they approve it."]
    : ["No access", "Your account is not active. Contact the superadmin if this is a mistake."];
  return <div className="door"><h1>{title}</h1><p className="soft">{body}</p><p style={{ margin: "14px 0" }}>Signed in as {me.email}</p><SignOut /></div>;
}
