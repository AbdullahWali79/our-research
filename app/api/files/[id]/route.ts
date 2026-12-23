import { q } from "@/lib/db";
import { currentMember } from "@/lib/members";
import { getProject, isUuid } from "@/lib/projects";
import { downloadUrl } from "@/lib/storage";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await currentMember();
  if (!me || me.status !== "active") return new Response("Unauthorized", { status: 401 });
  const [file] = isUuid(id)
    ? await q<{ project_id: string; object_key: string; name: string }>("SELECT project_id, object_key, name FROM files WHERE id = $1", [id])
    : [];
  if (!file || !(await getProject(me, file.project_id))) return new Response("Not found", { status: 404 });
  return new Response(null, { status: 302, headers: { location: await downloadUrl(file.object_key, file.name), "cache-control": "no-store" } });
}
