import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateEvent } from '@/lib/events';
export async function POST(request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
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
      'INSERT INTO outreach_events (title,event_date,location,details,published,created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [event.title, event.event_date, event.location, event.details, event.published, user.id]
    );
    await client.query('INSERT INTO audit_logs (user_id,action) VALUES ($1,$2)', [
      user.id,
      `Created event ${result.rows[0].id}`,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ id: result.rows[0].id });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return NextResponse.json({ error: 'Unable to save event.' }, { status: 500 });
  } finally {
    client.release();
  }
}
