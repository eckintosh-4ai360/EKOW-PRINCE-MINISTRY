import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';
export async function GET(request, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!/^\d+$/.test(id))
    return NextResponse.json({ error: 'Invalid attachment.' }, { status: 400 });
  const result = await db().query('SELECT * FROM attachments WHERE id=$1', [id]);
  if (!result.rowCount) return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  const file = result.rows[0];
  await db().query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
    user.id,
    'Downloaded attachment',
    file.widow_id,
  ]);
  return new Response(file.data, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${file.filename.replace(/[^a-zA-Z0-9._-]/g, '_')}"`,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
}
