import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import pg from "pg";

pg.types.setTypeParser(1082, (v) => v); // keep DATE as "YYYY-MM-DD", no timezone shift

let pool: pg.Pool | undefined;
function getPool() {
  if (!pool) {
    pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL!.replace("sslmode=require", "sslmode=verify-full"),
      max: 5,
    });
    pool.on("error", (e) => console.error("[db] idle client error", e.message));
    attachDatabasePool(pool);
  }
  return pool;
}

export async function q<T extends pg.QueryResultRow>(text: string, params: unknown[] = []) {
  return (await getPool().query<T>(text, params)).rows;
}

export type Tx = <T extends pg.QueryResultRow>(text: string, params?: unknown[]) => Promise<T[]>;
export async function tx<R>(fn: (q: Tx) => Promise<R>): Promise<R> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(async (text, params = []) => (await client.query(text, params)).rows as never);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
