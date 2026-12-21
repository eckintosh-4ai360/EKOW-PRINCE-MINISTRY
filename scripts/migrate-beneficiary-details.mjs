import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env or .env.local.');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`ALTER TABLE widows
    ADD COLUMN IF NOT EXISTS occupation TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS denomination TEXT NOT NULL DEFAULT ''`);
  console.log('Beneficiary occupation and denomination fields are ready.');
} finally {
  await pool.end();
}
