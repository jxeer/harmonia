# Changelog

All notable changes to Harmonia.

## v0.2.0-pre-beta — Hardened for invited-tester demos (2026-12-05)

Same feature set as v0.1.0, with security, reliability, and UX hardening.

### Security
- **WebSocket auth** — `userId` is now read from the session cookie on the upgrade request. Unauthenticated sockets are closed with code 1008.
- **Rate limiting** — `express-rate-limit` mounted on `/api/auth/login` (10/15min/IP), `/api/auth/signup` (5/hr/IP), `POST /api/connections` (30/hr/user).
- **Demo passwords** — Random + logged on each seed run, unless `SEED_PASSWORD` env var pins a known value. **Action required for invited-tester demos**: set `SEED_PASSWORD=password123` in Railway env vars. Without it, every redeploy regenerates the demo passwords and breaks logins for the seeded test accounts.

### Reliability
- **Health checks** — `/healthz` (liveness) and `/readyz` (DB-backed readiness) for Railway health monitoring.
- **Error telemetry** — `POST /api/telemetry/error` for client-side exceptions + `process.on('unhandledRejection'|'uncaughtException')` on the server.
- **DB backup** — `pg_dump` workflow documented for manual snapshots and GitHub Actions scheduled backups.

### UX
- **Real-time messaging in the browser** — `client/src/lib/ws.ts` connects to `/ws` on auth, dispatches incoming `new_message` events into the React Query cache. Requires `VITE_WS_URL=wss://<railway>` set in Vercel.
- **Unread message badge** — Sidebar counts unread across all conversations (was previously only the active one).
- **CSV export** — `GET /api/health-journal/export.csv` downloads the patient's persisted health journal entries.

### Documentation
- CSRF posture clarified: `SameSite=None; Secure` cookies + auth-required on all 15 state-changing routes + locked `Access-Control-Allow-Origin` = sufficient for single-origin prod.
- Provider search filter behavior clarified: client-side filter in `ProvidersView.tsx`, server-side filter also implemented in `storage.searchProviders`.

## v0.1.0 — Weekend MVP (2026-12-05)

First production deploy. Built end-to-end in a single weekend.

### Features

- **Auth**: email/password signup + login, Postgres-backed sessions, cross-site cookies for Vercel↔Railway
- **Patient**: provider directory with cultural filters, one-tap connect to providers, secure messaging with realtime WebSocket delivery, video calls (Jitsi), daily biometric journal (BP / glucose / weight / mood), care team dashboard
- **Provider**: dashboard with today's schedule + connected patients, per-patient biometric trends with Recharts, care-relationship guard on all cross-user endpoints
- **Admin**: seeded role with empty dashboard
- **UI**: wine/burgundy + Fraunces serif design (AI Studio), accessibility settings hook (text scale, high contrast, reduce motion)
- **Settings**: patient profile editor at `/settings`
- **Deploy**: monorepo, Vercel rewrites proxy `/api/*` to Railway, raw-SQL migrations + idempotent seed on every Railway start

### Infrastructure

- **Frontend**: Vercel, Vite build, output to `dist/public`
- **Backend**: Railway, Express on port 8080 (`$PORT`)
- **Database**: Railway Postgres, 10 tables, raw SQL migrations via `server/migrate.ts`
- **Seed**: `server/seed.ts` runs on every start, idempotent

### Known limitations (not in v0.1.0)

- No HIPAA compliance (Jitsi has no BAA; no audit log; no encrypted-at-rest)
- WebSocket auth trusts client-claimed userId (must read from session cookie before beta)
- No CSRF tokens (relies on `SameSite=None; Secure` cookies)
- No rate limiting (vulnerable to credential stuffing)
- Seed passwords are predictable (`password123`) — must rotate before beta
- No tests (only smoke scripts)
- No DB backups (Railway Postgres not backed up by default)
- No email notifications
- No password reset flow
- Search filters don't all apply server-side

See `PLAN.md` for the full deferred list.
