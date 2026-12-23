import "server-only";
import { siteUrl } from "./site";
import { createNeonAuth } from "@neon/auth/next/server";

let instance: ReturnType<typeof createNeonAuth> | undefined;
export const getAuth = () =>
  (instance ??= createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL!,
    cookies: { secret: process.env.NEON_AUTH_COOKIE_SECRET! },
  }));

/** Creates a login without touching the current admin's own session cookies. */
export async function createLogin(email: string, name: string, password: string) {
  const res = await fetch(`${process.env.NEON_AUTH_BASE_URL}/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: siteUrl() },
    body: JSON.stringify({ email, name, password }),
  });
  if (res.ok) return;
  const body = await res.json().catch(() => ({}));
  throw new Error(body.message ?? "Could not create the login");
}
