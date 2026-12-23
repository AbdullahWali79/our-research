import type { NextRequest } from "next/server";
import { getAuth } from "@/lib/auth";

let middleware: ReturnType<ReturnType<typeof getAuth>["middleware"]> | undefined;

// Convenience redirect and cookie refresh only: every page, action and route checks access itself.
export default function proxy(request: NextRequest) {
  if (request.headers.has("next-action")) return;
  middleware ??= getAuth().middleware({ loginUrl: "/auth/sign-in" });
  return middleware(request);
}
export const config = { matcher: ["/", "/projects/:path*", "/people/:path*", "/account", "/alerts", "/pending"] };
