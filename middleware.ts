import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";

let refresh: ReturnType<ReturnType<typeof getAuth>["middleware"]> | undefined;

// Convenience redirect and cookie refresh only: every page, action and route checks access itself.
export default function handle(request: NextRequest) {
  if (request.headers.has("next-action")) return;
  refresh ??= getAuth().middleware({ loginUrl: "/auth/sign-in" });
  return refresh(request);
}
export const config = { matcher: ["/dashboard", "/projects/:path*", "/people/:path*", "/history", "/account", "/alerts", "/pending"] };
