// Creates the superadmin once. The login gets a random password that is never shown:
// the owner sets the real one with the emailed code on /auth/forgot-password.
import { randomBytes } from "node:crypto";
import pg from "pg";

const email = process.env.SUPERADMIN_EMAIL?.trim().toLowerCase();
if (!email) throw new Error("Set SUPERADMIN_EMAIL in .env.local");
const client = new pg.Client({ connectionString: process.env.DATABASE_URL.replace("sslmode=require", "sslmode=verify-full") });
await client.connect();
try {
  await client.query(
    `INSERT INTO members (email, name, role, status) VALUES ($1, 'Super Admin', 'superadmin', 'active')
     ON CONFLICT (email) DO UPDATE SET role = 'superadmin', status = 'active'`, [email]);
  const { rowCount } = await client.query(`SELECT 1 FROM neon_auth."user" WHERE lower(email) = $1`, [email]);
  if (!rowCount) {
    const res = await fetch(`${process.env.NEON_AUTH_BASE_URL}/sign-up/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://localhost:3000" },
      body: JSON.stringify({ email, name: "Super Admin", password: randomBytes(32).toString("base64url") }),
    });
    if (!res.ok) throw new Error(`Sign-up failed: ${res.status} ${await res.text()}`);
  }
  console.log("superadmin ready:", email);
} finally {
  await client.end();
}
