import pg from 'pg';
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in .env or .env.local.');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(`ALTER TABLE widows
    ADD COLUMN IF NOT EXISTS number_of_children INTEGER,
    ADD COLUMN IF NOT EXISTS children_names TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[]`);
  console.log('Beneficiary children fields are ready.');
} finally {
  await pool.end();
}
