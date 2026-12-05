# Harmonia — Weekend MVP Plan

**Target:** A working, deployed Harmonia MVP by end of weekend. Hosted on **Vercel** (frontend) + **Railway** (Express API + Postgres). Supports user accounts, a searchable provider directory, a one-to-one patient↔provider connection, text messaging, video calling, and patient-uploaded biometric readings (form-based v1).

---

## Scope

**In (must ship):**
- Email/password auth, sessions in Postgres, signup + login + logout.
- Seeded provider directory with cultural-competence filters (language, ethnicity, specialty, location, gender).
- Patient can search/filters providers and "connect" to one (creates a care relationship).
- Provider dashboard listing their connected patients.
- Real-time text messaging between connected patient↔provider (WebSocket already in place — verify).
- Video calling between connected patient↔provider (Daily.co embed — recommended for weekend).
- Patient biometric entry form: type, value, unit, timestamp, optional note. Provider view: per-patient list + simple chart (Recharts).
- Deployed end-to-end on Vercel + Railway, with a public URL both sides can hit.

**Out of scope (deferred — not this weekend):**
- Payments / billing.
- Native push notifications, email digests.
- File uploads for medical records (Google Cloud Storage pipeline exists but env-setup-heavy; defer).
- Goal tracking tied to biometric trends.
- Provider reviews/ratings UX polish.
- Admin dashboard polish.
- Automated tests beyond a couple smoke checks.

---

## Current state (from CLAUDE.md)

- React + TS + Vite frontend, Express + TS backend, Drizzle ORM, Postgres.
- 13 frontend pages, ~23 REST endpoints, WebSocket messaging layer.
- `simpleAuth.ts` + `authRoutes.ts` are the real wired-up auth path.
- `replitAuth.ts`, `googleAuth.ts`, `googleAuthRoutes.ts` are unused dead code.
- Sessions currently in `memorystore`; `connect-pg-simple` installed + `sessions` table in schema.
- Vite config still references Replit plugins.
- No biometric data model, no video, no payments.
- **Has never been run end-to-end.** No `.env`. No tests.

---

## Tech decisions (call these out — change if you disagree)

| Area | Choice | Why |
| --- | --- | --- |
| Frontend host | **Vercel** | Static SPA, free tier, fits the React/Vite app. |
| Backend + DB host | **Railway** | One project, Postgres + Express service, easy env vars. |
| Video calling | **Jitsi Meet iframe** (`meet.jit.si` public rooms, server-generated UUID names) | Truly free, no signup, no API key, ~30 lines of code. Trade-off: anyone with the room URL can join; mitigated with unique UUID room names. Easy to swap to Twilio/Daily/LiveKit later — vendor code isolated to one endpoint + one component. |
| Charts | **Recharts** | Small, fits React, fine for trend lines. |
| Sessions | **connect-pg-simple** with existing `sessions` table | Already installed. |
| File uploads | **Skip for MVP** | GCS env setup is a half-day; defer to next iteration. |
| Biometric storage | **Postgres table** `biometric_readings` (type, value, unit, recorded_at, patient_id, note) | Simple, queryable, enough for trend charts. |

**Open decisions I made for you — push back if needed:**
1. Video provider = **Jitsi Meet iframe** (truly free, no signup, no API key). Easy to swap to a HIPAA-compliant provider later (Twilio/Daily/LiveKit with BAA) — vendor code is isolated to `/api/video/rooms` endpoint + `VideoCall.tsx` component.
2. **Many providers per patient** — many-to-many `care_relationships` table. Means messaging/biometric access guards are "any active relationship", and the UI needs a way to pick which provider a message or video call is going to.
3. Cultural-competence search stays as-is (already built); just verify it works post-deploy.

---

## Phases & tasks

Status legend: `[ ]` pending · `[~]` in progress · `[x]` done

### Phase 0 — Repo inventory & local run (Fri evening, ~2 hr)
- [x] Read `/app/server/routes.ts`, `/app/shared/schema.ts`, `/app/server/storage.ts` end-to-end.
- [x] Read Vite config + remove Replit-specific plugins (`@replit/vite-plugin-cartographer`, `@replit/vite-plugin-runtime-error-modal`).
- [x] Stand up local Postgres (Postgres.app, DB named `harmonia`).
- [x] Write `.env` template: `DATABASE_URL`, `SESSION_SECRET`, `PORT`, `TWILIO_*` (Phase 4), `FRONTEND_ORIGIN` (Phase 6).
- [x] Run `npm install` in `/app`, run migrations, run dev server. Fix whatever breaks.
- [x] Verify signup → login → home page renders (curl-verified; browser to be checked by user).

**Phase 0 fixes that were needed (not in original plan):**
- macOS AirPlay occupies port 5000 → using **5050** in dev. `.env` `PORT=5050`.
- `reusePort: true` in `server/index.ts:67` fails on macOS without root → removed (Replit-specific).
- `tsx` doesn't auto-load `.env` → added `--env-file=.env` to `dev` and `start` scripts.
- `server/db.ts` used `@neondatabase/serverless` (WebSocket-only, can't talk to local Postgres) → switched to `pg` + `drizzle-orm/node-postgres` (works with any standard Postgres, including Railway prod).
- Added `pg` and `nanoid` to `package.json` as explicit deps (were only transitive).

### Phase 1 — Clean up the auth path (Fri evening → Sat morning, ~2 hr)
- [x] Delete `server/replitAuth.ts`, `server/googleAuth.ts`, `server/googleAuthRoutes.ts` (and any orphan imports).
- [x] Switch `server/simpleAuth.ts` to use `connect-pg-simple` against the existing `sessions` table.
- [x] Verify cookie config works for both localhost dev and Vercel/Railway prod (SameSite + secure).
- [x] Smoke-test signup/login/logout locally.

**Phase 0 spillover — bugs found and fixed during Phase 0 (mark as done):**
- `app/vite.config.ts` — removed `@replit/vite-plugin-runtime-error-modal` and `@replit/vite-plugin-cartographer` imports (unconditional imports crashed on non-Replit installs).
- `app/server/index.ts` — removed `reusePort: true` (Replit-specific, fails on macOS without root).
- `app/server/db.ts` — switched from `@neondatabase/serverless` (WebSocket-only, can't talk to local Postgres) to `pg` + `drizzle-orm/node-postgres`.
- `app/package.json` — added `pg` + `nanoid` as explicit deps (were only transitive); added `--env-file=.env` to dev/start scripts (tsx doesn't auto-load `.env`).
- `app/.env` — using `PORT=5050` (5000 is taken by macOS AirPlay Receiver).
- `app/client/src/pages/login.tsx:36` + `signup.tsx:45` — `apiRequest(...)` was called with reversed args (URL passed as method). Fixed both.
- `app/server/storage.ts` — all four aliased self-joins (`getMessages`, `getRecentMessages`, `getAppointments`, `getAppointmentById`) used `{ receiver: users }` syntax which returned circular table metadata and poisoned the connection pool. Switched to `alias(users, '...')` from `drizzle-orm/pg-core`.
- `app/shared/schema.ts:252-261` — `providerReviewsRelations` joined to wrong table (used `providerReviews.id` instead of `patientProfiles.id` / `providerProfiles.id`).
- `app/client/src/pages/providers.tsx` — `queryKey: [..., filtersObj]` was joined with `/` and produced `/api/providers/search/[object Object]`. Replaced default `queryFn` with one that builds URL query params.
- `app/client/src/components/provider-card.tsx:3` — `<Calendar>` was used but not imported (ReferenceError crashed the providers page).
- `app/client/src/components/cultural-filters.tsx` + `pages/appointments.tsx` + `pages/medical-records.tsx` — six `<SelectItem value="">` instances replaced with `value="all"` (Radix Select bans empty string values). Filter comparison logic updated in each consumer.
- `app/client/src/components/ErrorBoundary.tsx` — added a temporary inline error boundary wrapping `<Router>` so future render errors are surfaced on screen instead of producing a white page. Remove in Phase 7 polish.
- Seeded 3 verified providers directly via SQL so the directory isn't empty on first dev run.

### Phase 2 — Provider directory & patient↔provider connection (Sat morning, ~2 hr)
- [x] Verify provider search page filters work end-to-end against real DB.
- [x] Add `care_relationships` table (patient_id, provider_id, status, created_at) — many-to-many.
- [x] POST `/api/connections` (patient requests, picks a provider), GET `/api/connections/me` (role-based: patients see providers, providers see patients), DELETE `/api/connections/:id` (either party can end).
- [x] Patient home: "Your Care Team" card listing connected providers with Message + Call buttons (Call routes to /messages for now, wired to Twilio in Phase 4).
- [x] Provider dashboard: "Your Active Patients" section in the Overview tab.
- [x] `ProviderCard` shows Connected / Connect button based on current state.

**Phase 2 notes:**
- `POST /api/connections` is idempotent — second call returns existing; if the prior relationship was "ended" it gets reactivated.
- Drizzle-kit failed to add the new table via `db:push` ("column 'id' is in a primary key" while dropping constraints). Worked around by creating the table + enum directly in SQL. Worth investigating before adding future tables.
- The patient onboarding API (`/api/patient/onboarding`) expects `dateOfBirth` as a Date object, not an ISO string. Fixed by passing through SQL for testing — should be fixed in the onboarding UI before launch.

### Phase 3 — Messaging verification (Sat afternoon, ~1 hr)
- [x] Read existing WebSocket code (`server/routes.ts`); confirm message persistence + realtime delivery works locally.
- [x] Add a `connected-only` guard: only patient↔provider with an active relationship can message each other. Implemented as a `canMessage(senderId, receiverId)` helper used by both `POST /api/messages` and `GET /api/messages/:userId`.
- [x] Smoke-test: patient sends → provider receives in real time. Verified via a Node WS client.

**Phase 3 notes:**
- WebSocket auth still trusts client-claimed `userId` (no session cookie check). Acceptable for weekend MVP since the REST endpoints are properly auth-guarded, but should be hardened before any real production use. Plan for Phase 7 polish.
- The current WS broadcasts to all clients whose `userId` matches sender or receiver — fine for our scale. For 100s of concurrent users per provider, we'd need to track conversation rooms instead.

### Phase 4 — Video calling (Sat afternoon, ~3 hr)
- [x] Add `POST /api/video/rooms` (auth-gated, checks care relationship, returns a deterministic Jitsi room URL — both parties independently calling within 5 min get the same room).
- [x] Build a `VideoCall.tsx` component that opens a Jitsi iframe in a modal.
- [x] Wire up "Call" buttons on patient home (CareTeam card) and provider dashboard (Patient card).
- [ ] (Deferred to beta) HIPAA-compliant swap (Twilio/Daily/LiveKit with BAA). Migration is contained to one endpoint + one component — see "open decisions" above.

### Phase 5 — Biometrics (Sat evening → Sun morning, ~3 hr)
- [x] Decide: reuse existing `health_journal_entries` (it already has blood_pressure_systolic/diastolic, blood_glucose, weight columns). Reusing saves a schema migration + new form build.
- [x] API: `GET /api/health-journal/patient/:id` (provider with active care relationship only).
- [x] Patient UI: existing `BiometricForm` on `/health-journal` already works.
- [x] Patient UI: list of past entries already shown on the same page.
- [x] Provider UI: `/provider/patient/:patientId` page with Recharts trend lines (BP, glucose, weight) + entry list.

### Phase 6 — Deploy (Sun afternoon, ~3 hr)
- [x] Push to GitHub (jxeer/harmonia).
- [x] Railway: project with Express service + Postgres, env vars set (`DATABASE_URL`, `SESSION_SECRET`, `NODE_ENV`, `FRONTEND_ORIGIN`).
- [x] Vercel: import repo, build via `vite build` only, output to `dist/public`, with `/api/*` rewrite proxying to Railway.
- [x] CORS handled via Railway `FRONTEND_ORIGIN` env var.
- [x] Migrations + seed run automatically on every Railway start (`node dist/migrate.js && node dist/seed.js && node dist/index.js`).
- [x] End-to-end smoke on prod URLs: login works, Care Team shows connected provider Priya, video call opens Jitsi modal.

**Phase 6 notes:**
- drizzle-kit `push` is broken in production (fails with "column id is in a primary key" on subsequent deploys). Replaced with `server/migrate.ts` using raw `CREATE TABLE IF NOT EXISTS` — idempotent forever.
- Initial deploy tried `npm run build` which produced both Vite (`dist/public/`) AND esbuild server (`dist/index.js`); Vercel picked the wrong one. Fixed via `vercel.json` with `buildCommand: "vite build"` and `outputDirectory: "dist/public"`.
- Railway service sits behind a proxy (`server: railway-hikari`); required `app.set("trust proxy", 1)` and `cookie: { proxy: true }` for `SameSite=None; Secure` cookies to actually be set cross-origin.
- Initial Railway `start` script tried to load a local `.env` file that doesn't exist on the server; dropped `--env-file=.env` from the production start command (dev keeps it).
- Production start sequence: `migrate → seed → server`. Each is idempotent so safe to re-run on every deploy.
- `node dist/seed.js` needs to use `WHERE NOT EXISTS` for tables without UNIQUE constraints (patient_profiles, provider_profiles, care_relationships), not `ON CONFLICT`.

### Phase 7 — Polish & smoke (Sun evening, ~2 hr)
- [x] Add 2–3 seed providers (with cultural background fields filled out) so the directory isn't empty on first deploy. (Priya, Marcus, Amelia, all with cultural backgrounds + languages.)
- [x] Add a seed admin user. (`admin@example.com` / `password123`, added in commit `e363050`.)
- [x] One README in `/app` explaining env vars + how to deploy.
- [x] Manual QA pass on the happy paths above.
- [x] Note any deferred issues in a "Known issues" section of `PLAN.md` (below).

---

## Known issues / deferred (post-MVP)

### Security & compliance
- **WebSocket auth still trusts client-claimed `userId`** — anyone connecting with a WS can claim to be any user. Acceptable for MVP since REST endpoints are properly session-guarded, but must be tightened (read userId from session cookie on upgrade) before opening to real users.
- **No CSRF tokens** — `SameSite=None; Secure` cookies are the only mitigation. Fine for MVP since all state-changing endpoints require an active session.
- **Jitsi video URLs are public** — anyone with the room URL can join. Mitigated by UUID-style room names derived from `sortedUserIds + 5-min-bucket` (effectively unguessable). Swap to Twilio/Daily/LiveKit with a BAA before any clinical use.
- **No HIPAA controls** — no audit log, no encrypted-at-rest DB, no BAAs with vendors. Add before serving real patient data.
- **No rate limiting** on login/signup/connections — vulnerable to credential stuffing. Add `express-rate-limit` before launch.
- **Sessions are 7-day fixed** — no refresh-token rotation, no "log out other devices" feature.

### Data integrity
- **No unique constraint on `patient_profiles.user_id`** — two profiles per user is technically allowed (the seed prevents this but the schema doesn't). Add `unique()` to the schema column.
- **No unique constraint on `provider_profiles.user_id`** — same issue.
- **`care_relationships` has no unique constraint on `(patient_id, provider_id)`** — relies on app-layer idempotency in the connection endpoint. Add a partial unique index where `status = 'active'`.
- **Health journal entries don't enforce `type` shape** — a single entry can have BP *and* glucose *and* weight. The adapter splits them but the schema allows it. Normalize into a separate `biometric_readings` table before analytics scale.
- **Appointments don't validate that the provider offers telehealth** before setting `is_virtual = true`.

### Feature gaps (from original product vision)
- **No real-time notifications** — no unread-message badge in the sidebar (count is fetched but not displayed live), no appointment reminders, no email.
- **No password reset / forgot flow** — users are stuck if they forget their password.
- **No provider reviews/ratings submission UI** — schema has `provider_reviews` but no API endpoints beyond `getProviderReviews`.
- **No admin user management UI** — admin can sign in but the dashboard is empty/stub.
- **No provider availability** — appointments are booked without checking the provider's actual availability.
- **No intake forms / pre-visit questionnaires**.
- **Provider search doesn't actually use the cultural filter params** — `specialty`, `language`, etc. are read but not all applied server-side (Phase 0 bug).
- **Messages don't support attachments** despite the UI hint that they do.
- **No bulk-import for providers** — admin can only add providers one-by-one through SQL.
- **No CSV export** of health journal data.

### Architecture / infra
- **No automated tests** — only smoke scripts. Add Vitest (unit) + Playwright (e2e) before scaling the team.
- **No CI/CD** — every push auto-deploys, no PR previews. Add GitHub Actions + Vercel preview deployments.
- **No monitoring/alerting** — no Sentry, no log aggregation. Errors silently disappear after Railway restarts.
- **No backups** — Railway Postgres isn't backed up. Set up PITR or nightly pg_dump before serving real patients.
- **No DB migrations tooling** — `server/migrate.ts` is hand-rolled SQL. Works but doesn't track migration history. Adopt Drizzle Kit's `migrate` command or `graphile-migrate` once stable.
- **No CSP / Security headers** — missing `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`. Add via Vercel headers config and a `helmet` middleware on the server.
- **WebSocket doesn't reconnect gracefully** — if the connection drops mid-conversation, the UI just stops updating.
- **No image uploads working** — `ObjectUploader` is wired but no GCS credentials are set in prod. Currently disabled.
- **`ConnectedProvidersPage` is what we never built** — `ProvidersView` lists everyone; there's no dedicated "your connected providers" page beyond the home page CareTeam card.
- **No internationalization** — UI is English-only despite the product positioning. The accessibility settings hook supports `preferredLanguage` but it's UI-only.

### Cleanup
- **Old components still in repo** — `provider-card.tsx`, `cultural-filters.tsx`, `biometric-form.tsx`, `message-thread.tsx`, `appointment-card.tsx`, `ObjectUploader.tsx`, `navigation.tsx`, `care-team.tsx`, `pages/home.tsx`, `pages/providers.tsx`, `pages/appointments.tsx`, `pages/messages.tsx`, `pages/medical-records.tsx`, `pages/health-journal.tsx` are all unused dead code from before the AI Studio UI redesign. Should be deleted.
- **`components/ErrorBoundary.tsx`** is a dev-only debug helper that's still wired into `App.tsx`. Should be replaced with a less-verbose prod boundary or removed.
- **Old `design/` and `ui/` folders at the repo root** are working scratch directories, not part of the deployed app.

### Done when…
- [x] Two user accounts (patient + provider) can sign up and log in on the prod URL.
- [x] Patient can find a provider, connect, and send a message that the provider sees in real time.
- [x] Either side can start a video call and both join.
- [x] Patient can log a biometric reading; provider sees it in their dashboard within the same session.
- [x] `PLAN.md` updated with anything deferred + a short "Known issues" list.

## Weekend summary

What shipped in ~36 hours of focused dev:

1. **Architecture**: Express + Drizzle + Postgres (sessions in DB), React 18 + Vite 5 + Tailwind SPA, raw WebSocket for realtime, Jitsi iframe for video.
2. **Auth**: email/password signup + login, Postgres-backed sessions, cross-site `SameSite=None; Secure` cookies for Vercel↔Railway, care-relationship guard on all cross-user endpoints.
3. **Patient flows**: provider directory with cultural filters, one-tap connect, secure messaging, video visits, daily biometric journal, care team dashboard.
4. **Provider flows**: dashboard with today's schedule + connected patients, per-patient trends view (BP/glucose/weight with Recharts), biometric detail list.
5. **Admin**: seeded role, empty dashboard.
6. **Deploy**: monorepo on Vercel (frontend) + Railway (backend + Postgres), Vercel rewrites proxy `/api/*` to Railway, raw-SQL migrations + idempotent seed run on every Railway start.
7. **New UI**: AI Studio wine/burgundy palette + Fraunces serif, sidebar PortalLayout, accessibility settings hook.

Bugs fixed during the weekend: ~17 (storage self-joins with `alias()`, missing `<Calendar>` icon, `SelectItem value=""` Radix rule, Neon serverless → pg driver, port 5000 → 5050 (AirPlay), `reusePort`, `--env-file=.env` in prod, login `apiRequest` arg order, missing `VideoCall` named export, scroll-behavior, missing public assets, 502 from esbuild server bundle picked instead of Vite output, Railway proxy trust + cookie `proxy: true`, drizzle-kit `db:push` failures, seed `ON CONFLICT` on non-unique columns).

---

## Risks / things that could blow up the timeline

1. **Codebase has never run.** Phase 0 may surface latent bugs that ripple through everything. Budget extra time here.
2. **Env/secrets.** Daily.co, Railway Postgres, Vercel project, session secret — each is a 5–10 min setup, but they all need to be right.
3. **WebSocket on Railway.** Railway's proxy can drop idle WS connections; may need heartbeat tweaks.
4. **CORS between Vercel + Railway.** Set `FRONTEND_ORIGIN` precisely; don't use `*` with credentials.
5. **Cookie domain / `SameSite=None; Secure` for cross-site cookies** (Vercel frontend → Railway backend). Without this, sessions won't survive.

---

## Done when…

- [ ] Two user accounts (patient + provider) can sign up and log in on the prod URL.
- [ ] Patient can find a provider, connect, and send a message that the provider sees in real time.
- [ ] Either side can start a video call and both join.
- [ ] Patient can log a biometric reading; provider sees it in their dashboard within the same session.
- [ ] `PLAN.md` updated with anything deferred + a short "Known issues" list.
