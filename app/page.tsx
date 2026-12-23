import { redirect } from "next/navigation";
import { requireMember } from "@/lib/members";

export default async function Home() {
  await requireMember();
  redirect("/dashboard");
}
