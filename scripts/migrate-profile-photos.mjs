import pg from 'pg';
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env or .env.local.');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`CREATE TABLE IF NOT EXISTS beneficiary_photos (
    widow_id BIGINT PRIMARY KEY REFERENCES widows(id),
    content_type TEXT NOT NULL,
    data BYTEA NOT NULL,
    created_by BIGINT REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  console.log('Profile photo storage is ready.');
} finally {
  await pool.end();
}
