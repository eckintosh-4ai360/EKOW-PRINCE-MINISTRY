import { NextResponse } from 'next/server';
import { currentUser, validOrigin } from '@/lib/auth';
import { db } from '@/lib/db';
import { validateRecord } from '@/lib/records';
export async function PUT(request, { params }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid record.' }, { status: 400 });
  const { clean: d, error } = validateRecord(await request.json());
  if (error) return NextResponse.json({ error }, { status: 400 });
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      `UPDATE widows SET full_name=$1,dob=$2,phone=$3,community=$4,address=$5,emergency_name=$6,emergency_relationship=$7,emergency_phone=$8,status=$9,notes=$10,number_of_children=$11,children_names=$12,gender=$13,emergency_priority=$14,occupation=$15,denomination=$16,updated_at=now() WHERE id=$17 AND archived=false RETURNING id`,
      [
        d.full_name,
        d.dob,
        d.phone,
        d.community,
        d.address,
        d.emergency_name,
        d.emergency_relationship,
        d.emergency_phone,
        d.status,
        d.notes,
        d.number_of_children,
        d.children_names,
        d.gender,
        d.emergency_priority,
        d.occupation,
        d.denomination,
        id,
      ]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    await client.query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
      user.id,
      'Updated record',
      id,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ id });
  } catch (e) {
    await client.query('ROLLBACK');
    console.error(e);
    return NextResponse.json({ error: 'Unable to save record.' }, { status: 500 });
  } finally {
    client.release();
  }
}

async function changeArchiveState(request, params, archived) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!validOrigin(request))
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  const { id } = await params;
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: 'Invalid record.' }, { status: 400 });
  const client = await db().connect();
  try {
    await client.query('BEGIN');
    const result = await client.query(
      'UPDATE widows SET archived=$1,updated_at=now() WHERE id=$2 AND archived=$3 RETURNING id',
      [archived, id, !archived]
    );
    if (!result.rowCount) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: 'Record not found.' }, { status: 404 });
    }
    await client.query('INSERT INTO audit_logs (user_id,action,record_id) VALUES ($1,$2,$3)', [
      user.id,
      archived ? 'Archived record' : 'Restored record',
      id,
    ]);
    await client.query('COMMIT');
    return NextResponse.json({ ok: true });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error(error);
    return NextResponse.json({ error: 'Unable to update record.' }, { status: 500 });
  } finally {
    client.release();
  }
}

export async function DELETE(request, { params }) {
  return changeArchiveState(request, params, true);
}
export async function PATCH(request, { params }) {
  return changeArchiveState(request, params, false);
}
