"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "./auth-client";

export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} aria-current={usePathname().startsWith(href) ? "page" : undefined}>{children}</Link>;
}
export function SignOut() {
  // Full page load, so nothing from this account stays in memory.
  return <button className="btn" onClick={async () => { await authClient.signOut(); window.location.assign("/auth/sign-in"); }}>Sign out</button>;
}
