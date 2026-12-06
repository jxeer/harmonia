# Harmonia

Culturally-competent healthcare platform — patients find providers who speak their language and share their background, log daily biometrics (BP, glucose, weight), and stay connected via secure messaging + video visits.

## Stack

- **Frontend**: React 18 + TypeScript + Vite 5 + Tailwind CSS 3 (portal SPA)
- **Backend**: Express 4 + TypeScript + Drizzle ORM + `pg` (PostgreSQL)
- **Realtime**: raw WebSocket server for live message delivery (server reads `userId` from session cookie; frontend connects via `client/src/lib/ws.ts`)
- **Sessions**: `express-session` + `connect-pg-simple` (Postgres-backed)
- **Video**: Jitsi Meet iframe embed (free, no account) — vendor code isolated to `client/src/components/video-call.tsx` + `server/src/routes.ts:POST /api/video/rooms`
- **Auth**: email + password (bcrypt), cookie sessions

## Repo layout

```
app/
├── client/          React + Vite SPA
│   ├── src/pages/   One per route (Home, Providers, Appointments, …)
│   ├── src/components/  UI building blocks
│   └── src/lib/adapters.ts  API → UI type conversions
├── server/          Express API + Drizzle + WebSocket
│   ├── index.ts     entry
│   ├── routes.ts    REST + WS
│   ├── migrate.ts   raw-SQL CREATE TABLE IF NOT EXISTS (replaces drizzle-kit push)
│   └── seed.ts      idempotent seed (4 users + 3 providers + 1 care relationship)
└── shared/
    └── schema.ts    Drizzle schema (used by client + server)

PLAN.md              weekend build log + known issues
../CLAUDE.md         AI assistant context (architecture, phase notes)
```

## Local development

### Prereqs
- Node.js 20+
- Postgres running locally (`brew install postgresql@16` or Postgres.app)

### Setup
```bash
cd app
cp .env.example .env       # edit DATABASE_URL etc.
npm install
npm run db:push            # creates tables (uses drizzle-kit; only safe in dev)
npm run seed               # seeds 4 users + 3 providers + 1 care relationship
npm run dev                # starts Express on :5050 with Vite middleware (HMR)
```

Visit `http://localhost:5050`.

### Test accounts (all password `password123`)

| Email | Role | Notes |
|---|---|---|
| `test@example.com` | patient | Pre-connected to Priya |
| `priya@example.com` | provider | Family Medicine, Hindi/Punjabi |
| `marcus@example.com` | provider | Mental Health |
| `amelia@example.com` | provider | OB/GYN |
| `admin@example.com` | admin | Admin dashboard access |

## Production deploy

### Architecture
- **Frontend**: Vercel (static SPA, serverless)
- **Backend**: Railway (long-running Express container)
- **Database**: Railway Postgres (linked to backend service)

### Backend → Railway

1. **New Project** → "Deploy from GitHub repo" → pick `jxeer/harmonia`
2. **Settings → Root Directory**: `app`
3. **Add a Postgres database** to the same project (canvas → + New → Database → PostgreSQL)
4. **Variables** on the Express service:
    ```
    DATABASE_URL       = <auto-injected from Postgres reference>
    SESSION_SECRET     = <openssl rand -hex 32>
    NODE_ENV           = production
    FRONTEND_ORIGIN    = https://<your-vercel-domain>.vercel.app
    SEED_PASSWORD      = password123     <-- set this so demo accounts stay predictable
    ```
5. Deploy. The start script (`npm run db:push && node dist/seed.js && node dist/index.js`) was simplified — production uses:
   ```
   node dist/migrate.js && node dist/seed.js && NODE_ENV=production node dist/index.js
   ```
6. **Settings → Networking → Generate Domain** to get the public URL.
   Format: `https://harmonia-production-XXXX.up.railway.app`

### Frontend → Vercel

1. **New Project** → "Import Git Repository" → pick `jxeer/harmonia`
2. `vercel.json` at repo root handles the rest:
    ```json
    {
      "framework": "vite",
      "buildCommand": "vite build",
      "outputDirectory": "dist/public",
      "rewrites": [
        { "source": "/api/:path*", "destination": "https://<railway-url>/api/:path*" },
        { "source": "/(.*)", "destination": "/index.html" }
      ]
    }
    ```
3. Update the `/api/:path*` rewrite destination to your actual Railway URL.
4. **Set `VITE_WS_URL`** in Vercel project settings → Environment Variables to `wss://<railway-url>` (no trailing slash). The frontend WebSocket connects directly to Railway because Vercel doesn't proxy WS upgrades through the `/api/*` rewrite.

The rewrites make the SPA think `/api/*` lives on the same origin as the static assets, so cookies (which are cross-site `SameSite=None; Secure`) work without any frontend code changes.

### Why not direct cross-origin?
If you skip the rewrites and have the frontend call `https://<railway>/api/*` directly, you can do that with a `VITE_API_URL` env var on Vercel. The rewrites approach is simpler because cookies stay first-party and there's no CORS surface area to manage.

## Environment variables

### Backend (`server`)

| Var | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string. Auto-injected by Railway when you link a Postgres service. Format: `postgresql://user:pass@host:5432/db` |
| `SESSION_SECRET` | yes | Random 32-byte hex string. `openssl rand -hex 32` |
| `NODE_ENV` | yes in prod | Set to `production` (the start command also sets it explicitly) |
| `FRONTEND_ORIGIN` | yes in prod | Full URL of your frontend (Vercel). Used for CORS allowlist. |
| `PORT` | no | Defaults to 5000; Railway sets `$PORT` automatically |

### Frontend (`client`)
None required. The frontend talks to `/api/*` which Vercel rewrites to Railway.

## Common operations

### View logs
```bash
# Railway: project → Express service → Logs
# Vercel: project → Deployments → click a deployment → Logs
```

### Add a new database migration
1. Add new `CREATE TABLE IF NOT EXISTS …` (or `ALTER TABLE …`) statement to `server/migrate.ts`
2. Push to main → Railway redeploys and runs the new migration on start

### Add a new seed user
Edit the `users` array in `server/seed.ts`. Idempotent — `ON CONFLICT DO NOTHING` and `WHERE NOT EXISTS` keep re-runs safe.

### Reset the database
In Railway, click the Postgres service → "Data" → "Reset" — destroys all data. The next Express redeploy will re-seed the test accounts.

## API endpoints (selection)

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/signup` | — | Create account + start session |
| `POST` | `/api/auth/login` | — | Verify password + start session |
| `POST` | `/api/auth/logout` | session | End session |
| `GET` | `/api/auth/user` | session | Current user |
| `GET` | `/api/providers/search` | public | List providers (with cultural filters) |
| `GET` | `/api/connections/me` | session | Patient → providers (or provider → patients) |
| `POST` | `/api/connections` | session | Patient creates a connection to a provider |
| `DELETE` | `/api/connections/:id` | session | Either party can end |
| `GET` | `/api/messages/:userId` | session | Conversation thread (care-relationship guarded) |
| `POST` | `/api/messages` | session | Send a message (care-relationship guarded, broadcast via WS) |
| `GET` | `/api/health-journal` | session | Patient's own health journal entries |
| `GET` | `/api/health-journal/patient/:id` | session | Provider view of a patient's entries (care-guarded) |
| `POST` | `/api/health-journal` | session | Patient logs a new entry |
| `POST` | `/api/video/rooms` | session | Generate Jitsi room URL (care-guarded) |
| `GET` | `/api/appointments` | session | List patient's or provider's appointments |
| `GET` | `/api/medical-records` | session | List patient's records (provider view: separate endpoint, not yet built) |

All API endpoints are in `server/routes.ts`.

## Known issues / deferred items

See `PLAN.md` for the running list. Highlights:

- **Jitsi video** — public room URLs, anyone with the link can join. Acceptable for MVP; swap to Twilio/Daily/LiveKit with a BAA for HIPAA.
- **CSRF posture** — we rely on `SameSite=None; Secure` cookies (set automatically in production). Combined with the fact that all 15 state-changing endpoints require an active session and the API isn't reachable cross-origin from arbitrary sites (`Access-Control-Allow-Origin` is locked to `FRONTEND_ORIGIN`), the practical attack surface is small. If we ever open the API to a different frontend domain, add `csurf` or a double-submit-cookie pattern.
- **Medical records uploads** — UI uses GCS pipeline but no GCS credentials are configured in prod. Disabled.
- **No tests** — only smoke scripts. Add Playwright + Vitest before scaling the team.
- **Single Postgres** — no backups, no read replicas. Fine for MVP, needs design before HIPAA.
- **No email/notifications** — no reminders, no verification emails, no password reset.

### What's been hardened (pre-beta)

- WebSocket reads `userId` from the session cookie (rejected if missing).
- Rate limits: 10 auth attempts / 15min / IP, 5 signups / hr / IP, 30 connection requests / hr / user.
- Health checks: `/healthz` (liveness), `/readyz` (DB round-trip).
- Demo-user passwords are random + logged on each seed run unless `SEED_PASSWORD` env var pins them.

### Backing up the database

Railway Postgres isn't backed up by default. To snapshot before risky changes:

```bash
# Pull DATABASE_URL from Railway (requires `railway` CLI linked to your project)
railway run -- pg_dump --no-owner --clean -Fc > backup-$(date +%F).dump

# Restore (drop and recreate the public schema first)
pg_restore --clean --if-exists --no-owner -d "$DATABASE_URL" backup-2026-12-05.dump
```

For scheduled backups, run the same `pg_dump` from GitHub Actions on a cron. Example workflow: `.github/workflows/backup.yml` — schedule `cron: '0 5 * * *'`, install Postgres client, run `pg_dump $DATABASE_URL > backup.sql`, upload artifact.

## License
MIT
