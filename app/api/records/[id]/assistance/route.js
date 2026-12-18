import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
export async function POST(request, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { id } = await params;
  const body = await request.json();
  const type = String(body.type || '').trim(),
    description = String(body.description || '').trim(),
    date = String(body.assistance_date || '');
  const parsed = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d+$/.test(id) ||
    !type ||
    type.length > 100 ||
    description.length > 4000 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== date
  )
    return NextResponse.json({ error: 'Enter a valid date and assistance type.' }, { status: 400 });
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      'INSERT INTO assistance (widow_id,assistance_date,type,description,created_by) SELECT id,$2,$3,$4,$5 FROM widows WHERE id=$1 AND archived=false RETURNING id',
      [id, date, type, description, user.id]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    await client.query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
      user.id,
      'Recorded assistance',
      id,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return NextResponse.json({ error: 'Unable to save assistance.' }, { status: 500 });
  } finally {
    client.release();
  }
}
