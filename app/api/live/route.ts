import { sealLive } from "@/lib/live";
import { currentMember } from "@/lib/members";

const headers = { "Cache-Control": "private, no-store" };

/** Renews a live subscription, only for the same person the page was loaded for. */
export async function POST(request: Request) {
  const { scope, memberId } = await request.json().catch(() => ({}));
  const me = await currentMember();
  if (!me || me.status !== "active" || me.id !== memberId) return Response.json({ error: "signed out" }, { status: 401, headers });
  const sealed = typeof scope === "string" ? sealLive(me, scope) : null;
  if (!sealed) return Response.json({ error: "unknown scope" }, { status: 400, headers });
  return Response.json(await sealed, { headers });
}
