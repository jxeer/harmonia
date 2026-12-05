# Harmonia — Project Context

This file is for Claude Code (or any AI assistant) working in this repo. Read this first.

## What this project is

Harmonia is a healthcare app connecting patients with culturally competent providers — and, per the current product direction (see `docs/business/product-vision.md`), its core differentiator is:

1. **Between-visit communication** — secure text messaging (partly built) and video calling (not built) between patient and provider.
2. **Patient-uploaded biometric tracking** (blood sugar, blood pressure, etc.) that providers review over time — not built yet, this is the main new feature to design and build.

Cultural competence (matching patients with providers who share their background/language) remains a core, already-built pillar — don't deprioritize it while building the new features above.

Competitive frame: think Healow, but with cultural-competence-first matching and biometric tracking as the anchor loop.

**Read `docs/business/product-vision.md` for the full picture before making product-direction decisions.**

## Repo layout

```
/app          — the actual codebase (React + Express + Postgres). This is what you'll run and edit.
/docs
  /business       — lean canvas, startup description, problem/solution fit, phased launch plan, product-vision.md (current direction)
  /pitch-deck     — investor deck (pdf + pptx)
  /wireframes     — early hand-drawn/mobile wireframes
  /design-assets  — logo, screenshots, stock photos, icon assets, DNS/domain setup screenshots, and a /legacy folder for superseded code (an old create-react-app waitlist landing page that predates the real app — kept for reference only, not part of the live app)
```

## Current state of `/app` (as of last audit)

Stack: React + TypeScript + Vite (frontend), Express + TypeScript (backend), Drizzle ORM over PostgreSQL, Google Cloud Storage for file uploads, raw WebSocket server for realtime messaging. Originally scaffolded on Replit — being migrated off it.

**This has never been run end-to-end.** No `.env` exists yet. Before anything else, expect to reconstruct one with at least: `DATABASE_URL`, `SESSION_SECRET`, and whatever Google Cloud Storage needs (`PUBLIC_OBJECT_SEARCH_PATHS`, `PRIVATE_OBJECT_DIR`, credentials).

**Built and working (in code, unverified end-to-end):**
- 13 frontend pages: landing, login, signup, onboarding, home, provider search, provider dashboard, admin dashboard, appointments, messages, health journal, medical records.
- Data model (`shared/schema.ts`) with users (patient/provider/admin roles), patient & provider profiles (including cultural background & language fields), appointments, messages, medical records, reviews, health journal entries.
- ~23 REST endpoints (`server/routes.ts`) plus a WebSocket layer for live message delivery.
- One real, wired-up auth path: `server/simpleAuth.ts` + `server/authRoutes.ts` (bcrypt + Express sessions, email/password).
- File upload pipeline (Uppy → Google Cloud Storage) with an object-ACL system gating medical record access.

**Known dead code / issues to clean up:**
- `server/replitAuth.ts` and `server/googleAuth.ts` / `server/googleAuthRoutes.ts` exist but are **not imported anywhere** — leftover from an abandoned auth migration (git log's last commit is literally mid-way through this). Safe to delete unless Google sign-in is wanted, in which case it needs to be finished and wired in, not resurrected as-is.
- Sessions are stored in-memory (`memorystore`) rather than Postgres, even though `connect-pg-simple` is installed and a `sessions` table already exists in the schema. Needs to be switched over before this is anything more than a local demo.
- Vite/build config still references Replit-specific plugins (`@replit/vite-plugin-cartographer`, `@replit/vite-plugin-runtime-error-modal`) — remove as part of moving off Replit.
- No tests anywhere in the repo.
- No telehealth video (no Twilio/Agora/WebRTC) and no biometric data model yet — these are the two big net-new builds per the current product vision.
- No payments/billing (Stripe etc.) — not in scope for beta per current priorities.

## Priority order for building toward beta

1. Get the app running locally against a real Postgres instance; fix whatever breaks.
2. Remove dead auth code; move session storage to Postgres.
3. Design and build the biometric data model (readings table: type, value, unit, timestamp, patient, optional note) + patient upload UI + a provider-facing view showing trends over time per patient.
4. Extend the existing messaging system as the primary between-visit communication channel (it's a good foundation already).
5. Add video calling between provider and patient (net-new — will need a third-party service like Twilio Video, Daily, or similar).
6. Keep cultural-competence-based provider search intact and polish it.
7. Later: goal tracking tied to biometric trends.

Scheduling, medical records, and admin tooling are useful supporting features, already reasonably built — don't spend new-feature effort here unless something's broken.
