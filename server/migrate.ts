// Idempotent raw-SQL migration. Replaces drizzle-kit push for production
// (drizzle-kit can't handle "tables already exist" — fails on every redeploy).
// Uses CREATE TABLE IF NOT EXISTS so it's safe to run on every start.

import { pool } from "./db";

// All tables in dependency order. Matches shared/schema.ts exactly.
const STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    email varchar UNIQUE NOT NULL,
    password_hash varchar NOT NULL,
    first_name varchar,
    last_name varchar,
    profile_image_url varchar,
    role varchar NOT NULL DEFAULT 'patient',
    is_onboarded boolean DEFAULT false,
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS sessions (
    sid varchar PRIMARY KEY,
    sess jsonb NOT NULL,
    expire timestamp NOT NULL
  )`,

  `CREATE TABLE IF NOT EXISTS indexes_id_ (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid()
  )`,

  `DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('patient', 'provider', 'admin');
   EXCEPTION WHEN duplicate_object THEN null;
   END $$`,

  `CREATE TABLE IF NOT EXISTS patient_profiles (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date_of_birth timestamp,
    gender varchar,
    cultural_background varchar,
    primary_language varchar,
    secondary_languages text[],
    emergency_contact_name varchar,
    emergency_contact_phone varchar,
    medical_conditions text[],
    medications text[],
    allergies text[],
    cultural_practices text,
    dietary_restrictions text,
    insurance_provider varchar,
    insurance_policy_number varchar,
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS provider_profiles (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id varchar NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    specialty varchar NOT NULL,
    cultural_backgrounds text[],
    languages_spoken text[],
    license_number varchar,
    years_of_experience integer,
    education text,
    certifications text[],
    bio text,
    cultural_competency_statement text,
    telehealth boolean DEFAULT false,
    in_person boolean DEFAULT false,
    accepts_insurance boolean DEFAULT false,
    location varchar,
    rating numeric(3,2) DEFAULT 0.00,
    review_count integer DEFAULT 0,
    subscription_tier varchar DEFAULT 'basic',
    is_verified boolean DEFAULT false,
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS health_journal_entries (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id varchar NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
    entry_date timestamp NOT NULL,
    blood_pressure_systolic integer,
    blood_pressure_diastolic integer,
    blood_glucose integer,
    weight numeric(5,2),
    weight_unit varchar DEFAULT 'lbs',
    mood varchar,
    sleep_hours numeric(3,1),
    sleep_quality varchar,
    physical_activity text,
    traditional_practices text,
    community_connection text,
    notes text,
    created_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS appointments (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id varchar NOT NULL REFERENCES patient_profiles(id),
    provider_id varchar NOT NULL REFERENCES provider_profiles(id),
    appointment_date timestamp NOT NULL,
    duration integer DEFAULT 30,
    type varchar NOT NULL,
    status varchar DEFAULT 'scheduled',
    is_virtual boolean DEFAULT false,
    meeting_link varchar,
    notes text,
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS messages (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    sender_id varchar NOT NULL REFERENCES users(id),
    receiver_id varchar NOT NULL REFERENCES users(id),
    appointment_id varchar REFERENCES appointments(id),
    content text NOT NULL,
    status varchar DEFAULT 'sent',
    is_read boolean DEFAULT false,
    created_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS medical_records (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id varchar NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
    provider_id varchar REFERENCES provider_profiles(id),
    title varchar NOT NULL,
    description text,
    record_type varchar NOT NULL,
    file_url varchar,
    file_name varchar,
    file_size integer,
    record_date timestamp NOT NULL,
    created_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS provider_reviews (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id varchar NOT NULL REFERENCES patient_profiles(id),
    provider_id varchar NOT NULL REFERENCES provider_profiles(id),
    appointment_id varchar REFERENCES appointments(id),
    rating integer NOT NULL,
    cultural_competency_rating integer NOT NULL,
    comment text,
    is_anonymous boolean DEFAULT false,
    created_at timestamp DEFAULT now()
  )`,

  `CREATE TABLE IF NOT EXISTS care_relationships (
    id varchar PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id varchar NOT NULL REFERENCES patient_profiles(id) ON DELETE CASCADE,
    provider_id varchar NOT NULL REFERENCES provider_profiles(id) ON DELETE CASCADE,
    status varchar NOT NULL DEFAULT 'active',
    initiated_by varchar NOT NULL,
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
  )`,
];

// indexes
const INDEXES: string[] = [
  `CREATE INDEX IF NOT EXISTS idx_session_expire ON sessions(expire)`,
  `CREATE INDEX IF NOT EXISTS idx_care_rel_patient ON care_relationships(patient_id)`,
  `CREATE INDEX IF NOT EXISTS idx_care_rel_provider ON care_relationships(provider_id)`,
];

async function main() {
  const client = await pool.connect();
  try {
    for (const sql of [...STATEMENTS, ...INDEXES]) {
      await client.query(sql);
    }
    console.log("[migrate] ✓ complete");
  } catch (e) {
    console.error("[migrate] failed:", e);
    process.exitCode = 1;
  } finally {
    client.release();
  }
}

main().then(() => process.exit(process.exitCode ?? 0));
