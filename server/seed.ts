// Idempotent seed for the Railway Postgres instance.
// Runs on every deploy via `npm start`; safe because every insert is guarded
// by ON CONFLICT (or NOT EXISTS for tables without unique constraints).
//
// Creates:
//   - 1 patient user (test@example.com) + patient profile
//   - 3 provider users + provider profiles (priya, marcus, amelia)
//   - 1 active care_relationship between test@example.com and priya
//
// Passwords:
//   - If SEED_PASSWORD env var is set, all demo users get that password.
//   - Otherwise a random password is generated and printed to the seed log
//     (one place: Railway deploy logs). Don't bake a predictable password
//     into the binary; pre-beta invited testers should be told the password
//     out-of-band.

import bcrypt from "bcrypt";
import crypto from "crypto";
import { pool } from "./db";

function generatePassword(): string {
  // URL-safe base64, 12 chars (~72 bits of entropy). Easy to copy/paste.
  return crypto.randomBytes(9).toString("base64url");
}

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const seedPassword = process.env.SEED_PASSWORD || generatePassword();
    if (!process.env.SEED_PASSWORD) {
      console.log(
        "[seed] DEMO PASSWORD (no SEED_PASSWORD set, generated one): " + seedPassword
      );
    }
    const passwordHash = await bcrypt.hash(seedPassword, 10);

    // Users
    const users = [
      { email: "test@example.com", first: "Test", last: "User", role: "patient" },
      { email: "priya@example.com", first: "Priya", last: "Sharma", role: "provider" },
      { email: "marcus@example.com", first: "Marcus", last: "Johnson", role: "provider" },
      { email: "amelia@example.com", first: "Amelia", last: "Rodriguez", role: "provider" },
      { email: "admin@example.com", first: "Harmonia", last: "Admin", role: "admin" },
    ];

    for (const u of users) {
      // Upsert: keep the existing user row but always refresh the password
      // hash so the value printed by this seed run is actually the one
      // that works for login.
      await client.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, is_onboarded, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
         ON CONFLICT (email) DO UPDATE
           SET password_hash = EXCLUDED.password_hash,
               updated_at = NOW()`,
        [u.email, passwordHash, u.first, u.last, u.role]
      );
    }

    // Patient profile for test user
    // user_id is FK but not UNIQUE — use WHERE NOT EXISTS instead of ON CONFLICT
    await client.query(
      `INSERT INTO patient_profiles (user_id, gender, cultural_background, primary_language, created_at, updated_at)
       SELECT id, 'female', 'South Asian', 'English', NOW(), NOW()
       FROM users WHERE email = 'test@example.com'
         AND NOT EXISTS (SELECT 1 FROM patient_profiles WHERE user_id = users.id)`
    );

    // Provider profiles
    const providers = [
      {
        email: "priya@example.com",
        specialty: "Family Medicine",
        location: "San Francisco, CA",
        cultural: ["South Asian", "Hindu"],
        languages: ["English", "Hindi", "Punjabi"],
        bio: "Family physician focused on culturally responsive primary care for South Asian and immigrant communities.",
        approach: "I honor patients' cultural and family context as part of their care.",
        telehealth: true,
        in_person: true,
        rating: "4.80",
        reviewCount: 24,
      },
      {
        email: "marcus@example.com",
        specialty: "Mental Health",
        location: "Atlanta, GA",
        cultural: ["African American", "Caribbean"],
        languages: ["English"],
        bio: "Therapist specializing in intergenerational trauma and culturally attuned mental health care for Black patients.",
        approach: "Mental health care should reflect your lived experience and cultural reality.",
        telehealth: true,
        in_person: false,
        rating: "4.70",
        reviewCount: 18,
      },
      {
        email: "amelia@example.com",
        specialty: "OB/GYN",
        location: "New York, NY",
        cultural: ["Hispanic/Latino", "Mediterranean"],
        languages: ["English", "Spanish", "Portuguese"],
        bio: "OB/GYN partnering with patients on pregnancy, reproductive health, and women's wellness across cultures.",
        approach: "Every patient deserves to be heard in their preferred language and cultural frame.",
        telehealth: true,
        in_person: true,
        rating: "4.90",
        reviewCount: 31,
      },
    ];

    for (const p of providers) {
      await client.query(
        `INSERT INTO provider_profiles (
           user_id, specialty, cultural_backgrounds, languages_spoken, location,
           bio, cultural_competency_statement, telehealth, in_person,
           rating, review_count, subscription_tier, is_verified, created_at, updated_at
         )
         SELECT id, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'premium', true, NOW(), NOW()
         FROM users WHERE email = $1
           AND NOT EXISTS (SELECT 1 FROM provider_profiles WHERE user_id = users.id)`,
        [
          p.email,
          p.specialty,
          p.cultural,
          p.languages,
          p.location,
          p.bio,
          p.approach,
          p.telehealth,
          p.in_person,
          p.rating,
          p.reviewCount,
        ]
      );
    }

    // Care relationship: test patient ↔ Priya (active)
    // care_relationships has no unique constraint, so use NOT EXISTS
    await client.query(
      `INSERT INTO care_relationships (patient_id, provider_id, status, initiated_by, created_at, updated_at)
       SELECT
         (SELECT id FROM patient_profiles WHERE user_id = (SELECT id FROM users WHERE email = 'test@example.com')),
         (SELECT id FROM provider_profiles WHERE user_id = (SELECT id FROM users WHERE email = 'priya@example.com')),
         'active', 'patient', NOW(), NOW()
       WHERE NOT EXISTS (
         SELECT 1 FROM care_relationships cr
         WHERE cr.patient_id = (SELECT id FROM patient_profiles WHERE user_id = (SELECT id FROM users WHERE email = 'test@example.com'))
           AND cr.provider_id = (SELECT id FROM provider_profiles WHERE user_id = (SELECT id FROM users WHERE email = 'priya@example.com'))
       )`
    );

    await client.query("COMMIT");
    console.log("[seed] ✓ complete");
  } catch (e) {
    await client.query("ROLLBACK");
    console.error("[seed] failed:", e);
    process.exitCode = 1;
  } finally {
    client.release();
  }
}

main().then(() => process.exit(process.exitCode ?? 0));
