import pg from 'pg';
import bcrypt from 'bcryptjs';

// The db:init command loads .env and .env.local with --env-file-if-exists.
if (
  !process.env.DATABASE_URL ||
  !process.env.ADMIN_EMAIL ||
  !process.env.ADMIN_PASSWORD ||
  process.env.ADMIN_PASSWORD.length < 12
) {
  console.error(
    'For initial setup, set DATABASE_URL, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 12 characters in .env or .env.local.'
  );
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (id BIGSERIAL PRIMARY KEY, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT true, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS widows (id BIGSERIAL PRIMARY KEY, full_name TEXT NOT NULL, dob DATE NOT NULL, phone TEXT NOT NULL, occupation TEXT NOT NULL DEFAULT '', denomination TEXT NOT NULL DEFAULT '', community TEXT NOT NULL DEFAULT '', address TEXT NOT NULL DEFAULT '', emergency_name TEXT NOT NULL, emergency_relationship TEXT NOT NULL DEFAULT '', emergency_phone TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Active', notes TEXT NOT NULL DEFAULT '', gender TEXT NOT NULL, emergency_priority TEXT NOT NULL DEFAULT 'None', number_of_children INTEGER, children_names TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[], created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(), created_by BIGINT REFERENCES users(id), archived BOOLEAN NOT NULL DEFAULT false);
    CREATE TABLE IF NOT EXISTS beneficiary_photos (widow_id BIGINT PRIMARY KEY REFERENCES widows(id), content_type TEXT NOT NULL, data BYTEA NOT NULL, created_by BIGINT REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS assistance (id BIGSERIAL PRIMARY KEY, widow_id BIGINT NOT NULL REFERENCES widows(id), assistance_date DATE NOT NULL, type TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', created_by BIGINT REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS attachments (id BIGSERIAL PRIMARY KEY, widow_id BIGINT NOT NULL REFERENCES widows(id), filename TEXT NOT NULL, content_type TEXT NOT NULL, data BYTEA NOT NULL, created_by BIGINT REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS outreach_events (id BIGSERIAL PRIMARY KEY, title TEXT NOT NULL, event_date DATE NOT NULL, location TEXT NOT NULL DEFAULT '', details TEXT NOT NULL DEFAULT '', published BOOLEAN NOT NULL DEFAULT false, created_by BIGINT REFERENCES users(id), created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS mnotify_settings (id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id), sender_id TEXT NOT NULL, api_key_ciphertext TEXT NOT NULL, api_key_iv TEXT NOT NULL, api_key_tag TEXT NOT NULL, updated_by BIGINT REFERENCES users(id), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS sms_attempts (id UUID PRIMARY KEY, widow_id BIGINT NOT NULL REFERENCES widows(id), requested_by BIGINT NOT NULL REFERENCES users(id), status TEXT NOT NULL CHECK (status IN ('pending', 'submitted', 'rejected', 'unknown')), provider_reference TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
    CREATE TABLE IF NOT EXISTS audit_logs (id BIGSERIAL PRIMARY KEY, user_id BIGINT REFERENCES users(id), action TEXT NOT NULL, record_id BIGINT, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
  `);
  const hash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
  const result = await pool.query(
    'INSERT INTO users (email, password_hash) VALUES ($1, $2) ON CONFLICT (email) DO NOTHING RETURNING id',
    [process.env.ADMIN_EMAIL.trim().toLowerCase(), hash]
  );
  console.log(
    result.rowCount
      ? 'Database initialized and administrator created.'
      : 'Database initialized. Administrator already exists; password was not changed.'
  );
} finally {
  await pool.end();
}
