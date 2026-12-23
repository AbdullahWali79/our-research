// The adapter copies .env.local into the worker bundle. Secrets belong in Cloudflare's secret store, so empty it.
import { writeFileSync } from "node:fs";
writeFileSync(".open-next/cloudflare/next-env.mjs", "export const production = {};\nexport const development = {};\nexport const test = {};\n");
console.log("removed local env values from the bundle");
