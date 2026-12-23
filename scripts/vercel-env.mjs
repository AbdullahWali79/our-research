// Writes .env.vercel (git-ignored): exactly the variables the Vercel project needs, taken from .env.local.
import { writeFileSync } from "node:fs";
const e = process.env;
const vars = {
  DATABASE_URL: e.DATABASE_URL,
  NEON_AUTH_BASE_URL: e.NEON_AUTH_BASE_URL,
  NEON_AUTH_COOKIE_SECRET: e.NEON_AUTH_COOKIE_SECRET,
  NEON_REALTIME_URL: e.NEON_REALTIME_URL,
  NEON_REALTIME_SECRET: e.NEON_REALTIME_SECRET,
  AWS_ENDPOINT_URL_S3: e.AWS_ENDPOINT_URL_S3,
  NEON_S3_REGION: e.AWS_REGION,
  NEON_S3_ACCESS_KEY_ID: e.AWS_ACCESS_KEY_ID,
  NEON_S3_SECRET_ACCESS_KEY: e.AWS_SECRET_ACCESS_KEY,
  NEON_AI_GATEWAY_BASE_URL: e.NEON_AI_GATEWAY_BASE_URL,
  NEON_AI_GATEWAY_TOKEN: e.NEON_AI_GATEWAY_TOKEN,
  SMTP_USER: e.SMTP_USER, SMTP_PASSWORD: e.SMTP_PASSWORD, AI_MODEL: e.AI_MODEL,
};
const missing = Object.keys(vars).filter((k) => !vars[k] && !["SMTP_USER", "SMTP_PASSWORD", "AI_MODEL"].includes(k));
if (missing.length) throw new Error(`Missing in .env.local: ${missing.join(", ")}`);
writeFileSync(".env.vercel", Object.entries(vars).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
console.log("wrote .env.vercel for Neon branch", e.NEON_BRANCH);
