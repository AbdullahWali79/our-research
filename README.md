# Our Research Group

Tracks research projects from topic to publication: who has each project, its stage, deadline, files and history.

- **Superadmin**: adds people, makes admins, activates/deactivates anyone, sees every project.
- **Admin**: starts projects, sets title, deadline, link and team, approves join requests, adds members.
- **Member**: sees projects they are in; the person holding a project changes its stage and hands it over.

Stack: Next.js on Vercel; Neon Postgres, Auth, Object Storage, Realtime, Functions (daily deadline reminders) and AI Gateway (summaries).

## Commands

```
npm run dev            # http://localhost:3000
npm run db:migrate     # apply db/*.sql to the linked Neon branch
npm run admin:create   # create the superadmin from SUPERADMIN_EMAIL
npm run env:vercel     # write .env.vercel for the Vercel project
neon deploy --env .env.local --update-existing   # apply neon.ts
```

The superadmin sets their password at `/auth/forgot-password`. Task emails need `SMTP_USER` and `SMTP_PASSWORD` (Gmail App Password), see `.env.example`.
