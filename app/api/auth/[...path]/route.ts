import { getAuth } from "@/lib/auth";

type Handler = ReturnType<ReturnType<typeof getAuth>["handler"]>;
let handler: Handler | undefined;
const h = () => (handler ??= getAuth().handler());

export const GET: Handler["GET"] = (...a) => h().GET(...a);
export const POST: Handler["POST"] = (...a) => h().POST(...a);
