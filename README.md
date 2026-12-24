# Our Research Group

Tracks research projects from topic to publication: who has each project, its stage, deadline, links and history.

- **Superadmin**: adds people, makes admins, activates/deactivates anyone, sees every project.
- **Admin**: starts projects, sets title, deadline, link and team, approves join requests, adds members.
- **Member**: sees projects they are in, marks their own task done; the person holding a project changes its stage and hands it over. The new holder accepts it or sends it back with a reason.
- **Journal submissions**: one open at a time. A rejection returns the project to "Final draft" for the next journal; the old record stays.
- **Fixing mistakes**: everyone can edit their own comments, notes, recorded reviewer comments and submissions, for example to replace a wrong link. The history shows that an edit was made.
- **Stuck**: open, not waiting for a journal, no update for 7 days. The admin is alerted after 7 and 14 days.
- **Deadline reminders**: daily from 3 days before to 3 days after, then weekly.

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
