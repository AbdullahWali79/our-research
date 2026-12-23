import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import pg from "pg";

pg.types.setTypeParser(1082, (v) => v); // keep DATE as "YYYY-MM-DD", no timezone shift

const newPool = (max: number) => {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL!.replace("sslmode=require", "sslmode=verify-full"),
    max,
  });
  pool.on("error", (e) => console.error("[db] idle client error", e.message));
  return pool;
};

// Cloudflare Workers forbids using one request's socket from another, so there each request gets its own
// small pool, dropped with the request. Under plain Node one shared pool is enough.
const perRequest = new WeakMap<object, pg.Pool>();
let shared: pg.Pool | undefined;
function getPool() {
  const ctx = onWorkers() ? getCloudflareContext().ctx : undefined;
  if (!ctx) return (shared ??= newPool(5));
  let pool = perRequest.get(ctx);
  if (!pool) perRequest.set(ctx, (pool = newPool(3)));
  return pool;
}
const onWorkers = () => globalThis.navigator?.userAgent === "Cloudflare-Workers";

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
