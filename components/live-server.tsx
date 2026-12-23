import { openLive } from "@/lib/live";
import type { Member } from "@/lib/members";
import { Live } from "./live";

export async function LiveScope({ me, scope }: { me: Member; scope: string }) {
  const live = await openLive(me, scope);
  return live && <Live key={scope} sealed={live.sealed} rows={live.rows} scope={scope} memberId={me.id} />;
}
