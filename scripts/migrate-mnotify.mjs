import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env or .env.local.');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`CREATE TABLE IF NOT EXISTS mnotify_settings (
    id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
    sender_id TEXT NOT NULL,
    api_key_ciphertext TEXT NOT NULL,
    api_key_iv TEXT NOT NULL,
    api_key_tag TEXT NOT NULL,
    updated_by BIGINT REFERENCES users(id),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  console.log('mNotify settings storage is ready.');
} finally {
  await pool.end();
}
