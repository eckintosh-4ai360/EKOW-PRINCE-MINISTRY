import pg from 'pg';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL in .env or .env.local before loading site media.');
  process.exit(1);
}

const media = ['logo', 'community', 'hero'];
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query(`CREATE TABLE IF NOT EXISTS site_media (
    name TEXT PRIMARY KEY,
    content_type TEXT NOT NULL,
    data BYTEA NOT NULL,
    sha256 TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  for (const name of media) {
    const path = fileURLToPath(new URL(`../assets/site-media/${name}.webp`, import.meta.url));
    const data = await readFile(path);
    const sha256 = createHash('sha256').update(data).digest('hex');
    await client.query(
      `INSERT INTO site_media (name, content_type, data, sha256)
      VALUES ($1, 'image/webp', $2, $3)
      ON CONFLICT (name) DO UPDATE SET content_type = EXCLUDED.content_type,
        data = EXCLUDED.data, sha256 = EXCLUDED.sha256, updated_at = now()
      WHERE site_media.sha256 IS DISTINCT FROM EXCLUDED.sha256 OR site_media.content_type IS DISTINCT FROM EXCLUDED.content_type`,
      [name, data, sha256]
    );
    console.log(`Stored ${name}.webp in site media.`);
  }
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  console.error('Unable to load site media:', error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
