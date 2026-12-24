import { LiveRoot } from "@/components/live";
import { LiveScope } from "@/components/live-server";
import { NavLink, SignOut } from "@/components/nav";
import { q } from "@/lib/db";
import { requireMember } from "@/lib/members";

// Needs the session and runtime secrets, so never prerender it during the build.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireMember();
  const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM notifications WHERE member_id = $1 AND read_at IS NULL", [me.id]);
  return (
    <LiveRoot url={process.env.NEON_REALTIME_URL!}>
      <header className="top"><div>
        <span className="name">Our Research Group</span>
        <NavLink href="/dashboard">Dashboard</NavLink>
        <NavLink href="/projects">Projects</NavLink>
        <NavLink href="/history">History</NavLink>
        {me.role !== "member" && <NavLink href="/people">People</NavLink>}
        <NavLink href="/alerts">{n ? `Alerts (${n})` : "Alerts"}</NavLink>
        <span className="push" /><NavLink href="/account">{me.name}</NavLink><SignOut />
      </div></header>
      <main>{children}</main>
      <LiveScope me={me} scope="alerts" />
    </LiveRoot>
  );
}
