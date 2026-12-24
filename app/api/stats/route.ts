import { publicStats } from "@/lib/stats";

export const dynamic = "force-dynamic";

/** Public on purpose: the landing page polls it. Only counts per stage, see lib/stats. */
export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    return Response.json(await publicStats(), { headers });
  } catch (e) {
    console.error("[stats]", e);
    return Response.json({ error: "unavailable" }, { status: 503, headers });
  }
}
