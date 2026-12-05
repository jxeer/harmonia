# Changelog

All notable changes to Harmonia.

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
