import { redirect } from "next/navigation";
import { requireMember } from "@/lib/members";

// Needs the session and runtime secrets, so never prerender it during the build.
export const dynamic = "force-dynamic";

export default async function Home() {
  await requireMember();
  redirect("/dashboard");
}
