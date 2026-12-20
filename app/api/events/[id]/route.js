import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateEvent } from '@/lib/events';
export async function PUT(request, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid event.' }, { status: 400 });
  let input;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid event.' }, { status: 400 });
  }
  const { event, error } = validateEvent(input);
  if (error) return NextResponse.json({ error }, { status: 400 });
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      'UPDATE outreach_events SET title=$1,event_date=$2,location=$3,details=$4,published=$5,updated_at=now() WHERE id=$6 RETURNING id',
      [event.title, event.event_date, event.location, event.details, event.published, id]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    await client.query('INSERT INTO audit_logs (user_id,action) VALUES ($1,$2)', [
      user.id,
      `Updated event ${id}`,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return NextResponse.json({ error: 'Unable to save event.' }, { status: 500 });
  } finally {
    client.release();
  }
}
