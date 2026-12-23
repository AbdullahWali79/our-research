import { defineConfig } from "@neon/config/v1";

const smtp = (name: string) => ({ value: process.env[name], required: false as const });

export default defineConfig({
  auth: true,
  aiGateway: true,
  preview: {
    realtime: {
      // Browser origins allowed to open live subscriptions.
      allowedOrigins: [
        "http://localhost:3000",
        ...(process.env.APP_URL?.startsWith("https://") ? [process.env.APP_URL] : []),
      ],
    },
  },
  functions: {
    reminders: {
      name: "Deadline reminders",
      source: "./functions/reminders.ts",
      env: {
        APP_URL: smtp("APP_URL"),
        SMTP_USER: smtp("SMTP_USER"),
        SMTP_PASSWORD: smtp("SMTP_PASSWORD"),
      },
    },
  },
  triggers: {
    // 04:00 UTC = 09:00 in Pakistan
    dailyreminders: { type: "schedule", function: "reminders", cron: "0 4 * * *" },
  },
  buckets: {
    uploads: { access: "private" },
  },
  branch: (branch) => (branch.isDefault || branch.exists ? {} : { ttl: "7d" }),
});
