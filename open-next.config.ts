import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default {
  // Every page is rendered per signed-in member, so no shared page cache is configured.
  ...defineCloudflareConfig(),
  // Turbopack's output needs symlinks, which Windows refuses without Developer Mode.
  buildCommand: "npx next build --webpack",
};
