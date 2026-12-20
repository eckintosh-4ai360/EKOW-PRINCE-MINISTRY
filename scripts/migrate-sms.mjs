import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env or .env.local.');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`CREATE TABLE IF NOT EXISTS sms_attempts (
    id UUID PRIMARY KEY,
    widow_id BIGINT NOT NULL REFERENCES widows(id),
    requested_by BIGINT NOT NULL REFERENCES users(id),
    status TEXT NOT NULL CHECK (status IN ('pending', 'submitted', 'rejected', 'unknown')),
    provider_reference TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  console.log('SMS history storage is ready.');
} finally {
  await pool.end();
}
