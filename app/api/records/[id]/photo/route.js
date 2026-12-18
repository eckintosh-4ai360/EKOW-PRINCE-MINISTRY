import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET(request, { params }) {
  if (!(await currentUser())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid record.' }, { status: 400 });
  const result = await db().query(
    'SELECT p.content_type,p.data FROM beneficiary_photos p JOIN widows w ON w.id=p.widow_id WHERE p.widow_id=$1 AND w.archived=false',
    [id]
  );
  if (!result.rowCount) return NextResponse.json({ error: 'Photo not found.' }, { status: 404 });
  return new Response(result.rows[0].data, {
    headers: {
      'Content-Type': result.rows[0].content_type,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'Cache-Control': 'private, no-store',
    },
  });
}
