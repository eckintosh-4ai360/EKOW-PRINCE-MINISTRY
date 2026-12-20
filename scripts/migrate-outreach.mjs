import pg from 'pg';
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env or .env.local.');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`
    ALTER TABLE widows ADD COLUMN IF NOT EXISTS gender TEXT NOT NULL DEFAULT 'Not recorded';
    ALTER TABLE widows ALTER COLUMN gender DROP DEFAULT;
    ALTER TABLE widows ADD COLUMN IF NOT EXISTS emergency_priority TEXT NOT NULL DEFAULT 'None';
    CREATE TABLE IF NOT EXISTS outreach_events (
      id BIGSERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      event_date DATE NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      published BOOLEAN NOT NULL DEFAULT false,
      created_by BIGINT REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  console.log('Outreach and emergency fields are ready.');
} finally {
  await pool.end();
}
